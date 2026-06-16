import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { auth, db, googleProvider, handleFirestoreError, OperationType } from "../firebase";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { collection, doc, onSnapshot, setDoc, query, orderBy } from "firebase/firestore";
import { BusShelterAudit, UrgentAlert } from "../types";
import { playUrgentNotificationSound, playSuccessSound } from "../utils/audio";

interface InspectionContextType {
  currentUser: User | null;
  loadingAuth: boolean;
  isOnline: boolean;
  audits: BusShelterAudit[];
  alerts: UrgentAlert[];
  pendingAudits: BusShelterAudit[];
  syncing: boolean;
  loginWithGoogle: () => Promise<void>;
  logoutUser: () => Promise<void>;
  submitAudit: (audit: Omit<BusShelterAudit, "inspectorId" | "inspectorEmail" | "createdAt" | "updatedAt">) => Promise<void>;
  resolveAlert: (alertId: string) => Promise<void>;
  forceSyncOffline: () => Promise<void>;
  desktopNotification: string | null;
  clearDesktopNotification: () => void;
}

const InspectionContext = createContext<InspectionContextType | undefined>(undefined);

export const useInspection = () => {
  const context = useContext(InspectionContext);
  if (!context) {
    throw new Error("useInspection must be used inside an InspectionProvider");
  }
  return context;
};

// Helper to convert Firestore timestamp structures to ISO strings
const formatFirestoreTimestamp = (ts: any): string => {
  if (!ts) return new Date().toISOString();
  if (ts.toDate && typeof ts.toDate === "function") {
    return ts.toDate().toISOString();
  }
  if (ts.seconds) {
    return new Date(ts.seconds * 1000).toISOString();
  }
  return String(ts);
};

export const InspectionProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  // Connectivity indicators
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  
  // Synchronized States
  const [audits, setAudits] = useState<BusShelterAudit[]>([]);
  const [alerts, setAlerts] = useState<UrgentAlert[]>([]);
  
  // Offline State caching
  const [pendingAudits, setPendingAudits] = useState<BusShelterAudit[]>([]);
  
  // Visual Alert / Push notification state
  const [desktopNotification, setDesktopNotification] = useState<string | null>(null);

  // 1. Monitor network status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-trigger synchronization when connection is re-established
      attemptAutoSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    
    // Initial offline cache loading
    loadPendingCache();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // 2. Load pending audits from LocalStorage
  const loadPendingCache = () => {
    try {
      const cached = localStorage.getItem("pending_bus_audits");
      if (cached) {
        setPendingAudits(JSON.parse(cached));
      }
    } catch (e) {
      console.error("Error loading offline caches:", e);
    }
  };

  // 3. Setup Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoadingAuth(false);
    });
    return unsubscribe;
  }, []);

  // 4. Set up real-time queries once authenticated and online
  useEffect(() => {
    if (!currentUser || !isOnline) {
      if (!isOnline && currentUser) {
        // Mock offline reads: we will keep what we already have or show clean warning
        console.log("Offline mode - using cached local states");
      }
      return;
    }

    const alertsPath = "alerts";
    const auditsPath = "audits";

    // Real-time audits query ordered by createdAt
    const qAudits = query(collection(db, auditsPath));
    const unsubscribeAudits = onSnapshot(
      qAudits,
      (snapshot) => {
        const loadedAudits: BusShelterAudit[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          loadedAudits.push({
            id: docSnap.id,
            shelterId: d.shelterId || "",
            shelterName: d.shelterName || "",
            route: d.route || "",
            structureIntact: d.structureIntact ?? true,
            panelsIntact: d.panelsIntact ?? true,
            lightingFunctional: d.lightingFunctional || "yes",
            seatingFunctional: d.seatingFunctional ?? true,
            trashCanPresent: d.trashCanPresent ?? true,
            schedulePresent: d.schedulePresent ?? true,
            wheelchairSpaceClear: d.wheelchairSpaceClear ?? true,
            sidewalkRampFunctional: d.sidewalkRampFunctional ?? true,
            tactileWarningsPresent: d.tactileWarningsPresent || "yes",
            brailleSignagePresent: d.brailleSignagePresent ?? true,
            status: d.status || "passed",
            accessibility: d.accessibility || "compliant",
            cleanliness: d.cleanliness || "excellent",
            photos: d.photos || [],
            location: d.location || null,
            comments: d.comments || "",
            inspectorId: d.inspectorId || "",
            inspectorEmail: d.inspectorEmail || "",
            createdAt: formatFirestoreTimestamp(d.createdAt),
            updatedAt: formatFirestoreTimestamp(d.updatedAt)
          });
        });
        
        // Sort descending locally to avoid index errors
        loadedAudits.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setAudits(loadedAudits);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, auditsPath);
      }
    );

    // Real-time alerts query for urgent actions
    const qAlerts = query(collection(db, alertsPath));
    const unsubscribeAlerts = onSnapshot(
      qAlerts,
      (snapshot) => {
        const loadedAlerts: UrgentAlert[] = [];
        let hasNewUrgent = false;
        
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          loadedAlerts.push({
            id: docSnap.id,
            shelterId: d.shelterId || "",
            shelterName: d.shelterName || "",
            route: d.route || "",
            issue: d.issue || "",
            severity: "urgent",
            status: d.status || "open",
            inspectorId: d.inspectorId || "",
            inspectorEmail: d.inspectorEmail || "",
            createdAt: formatFirestoreTimestamp(d.createdAt),
            updatedAt: formatFirestoreTimestamp(d.updatedAt)
          });
        });

        loadedAlerts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        // Dynamic push alert simulation: If a new "open" urgent alert is added compared to existing ones, trigger sound + banner
        setAlerts((prevAlerts) => {
          if (prevAlerts.length > 0 && loadedAlerts.length > prevAlerts.length) {
            const newlyAdded = loadedAlerts.filter(na => !prevAlerts.some(pa => pa.id === na.id) && na.status === "open");
            if (newlyAdded.length > 0) {
              const latest = newlyAdded[0];
              playUrgentNotificationSound();
              setDesktopNotification(`URGENT REPAIR REQUIRED: ${latest.shelterName} (${latest.issue})`);
            }
          }
          return loadedAlerts;
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, alertsPath);
      }
    );

    return () => {
      unsubscribeAudits();
      unsubscribeAlerts();
    };
  }, [currentUser, isOnline]);

  // Google Sign-In Method using Popup
  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      playSuccessSound();
    } catch (e) {
      console.error("Auth signin popup exception:", e);
    }
  };

  // Logout Method
  const logoutUser = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Auth logout exception:", e);
    }
  };

  // Submit Bus Shelter Audit
  const submitAudit = async (auditData: Omit<BusShelterAudit, "inspectorId" | "inspectorEmail" | "createdAt" | "updatedAt">) => {
    const inspectorId = currentUser?.uid || "offline-inspector";
    const inspectorEmail = currentUser?.email || "offline-inspector@agency.org";
    
    // Create Audit Object shape
    const newAudit: BusShelterAudit = {
      ...auditData,
      inspectorId,
      inspectorEmail,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (!isOnline) {
      // Offline mode caching
      const updatedQueue = [...pendingAudits, newAudit];
      setPendingAudits(updatedQueue);
      localStorage.setItem("pending_bus_audits", JSON.stringify(updatedQueue));
      
      // Simulate physical offline chime
      playSuccessSound();
      setDesktopNotification(`OFFLINE SUCCESS: Saved report locally. Will sync automatically once reconnected.`);
      return;
    }

    // Online write pipeline
    try {
      const auditsRef = doc(db, "audits", newAudit.id);
      
      // Firestore native write with server date injection to satisfy security rules check
      await setDoc(auditsRef, {
        ...newAudit,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // If status requires Urgent Action, also seed the Alerts table to trigger real-time notification snap
      if (newAudit.status === "urgent_action") {
        const alertId = `AL-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
        const newAlert: UrgentAlert = {
          id: alertId,
          shelterId: newAudit.shelterId,
          shelterName: newAudit.shelterName,
          route: newAudit.route,
          issue: newAudit.comments || "Structural or accessibility hazard reported",
          severity: "urgent",
          status: "open",
          inspectorId,
          inspectorEmail,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        const alertRef = doc(db, "alerts", alertId);
        await setDoc(alertRef, {
          ...newAlert,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        
        playUrgentNotificationSound();
        setDesktopNotification(`ALERT BROADCAST: ${newAudit.shelterName} has urgent faults registered on the panel.`);
      } else {
        playSuccessSound();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `audits/${newAudit.id}`);
    }
  };

  // Resolve repair Alerts
  const resolveAlert = async (alertId: string) => {
    if (!isOnline) {
      setDesktopNotification("Internet connected is required to process repair updates.");
      return;
    }
    try {
      const alertRef = doc(db, "alerts", alertId);
      await setDoc(alertRef, {
        status: "resolved",
        updatedAt: new Date()
      }, { merge: true });
      playSuccessSound();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `alerts/${alertId}`);
    }
  };

  // Push Offline sync pipeline
  const forceSyncOffline = async () => {
    if (!isOnline || pendingAudits.length === 0) return;
    setSyncing(true);

    try {
      for (const pendingAudit of pendingAudits) {
        const auditRef = doc(db, "audits", pendingAudit.id);
        
        // Write the cached audit, refreshing timestamps to current write execution
        await setDoc(auditRef, {
          ...pendingAudit,
          createdAt: new Date(),
          updatedAt: new Date()
        });

        // Trigger supplementary alerts if urgent status
        if (pendingAudit.status === "urgent_action") {
          const alertId = `AL-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
          const alertRef = doc(db, "alerts", alertId);
          await setDoc(alertRef, {
            id: alertId,
            shelterId: pendingAudit.shelterId,
            shelterName: pendingAudit.shelterName,
            route: pendingAudit.route,
            issue: pendingAudit.comments || "Urgent repair caught offline",
            severity: "urgent",
            status: "open",
            inspectorId: pendingAudit.inspectorId,
            inspectorEmail: pendingAudit.inspectorEmail,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }
      }

      // Flush local states upon complete sync
      setPendingAudits([]);
      localStorage.removeItem("pending_bus_audits");
      playSuccessSound();
      setDesktopNotification(`OFFLINE QUEUE SYNCED: Successfully uploaded ${pendingAudits.length} pending reports!`);
    } catch (e) {
      console.error("Offline sync stream execution errors:", e);
      setDesktopNotification("Synchronization failed due to missing authorization. Please sign in again.");
    } finally {
      setSyncing(false);
    }
  };

  // Auto trigger check
  const attemptAutoSync = () => {
    const cached = localStorage.getItem("pending_bus_audits");
    if (cached && JSON.parse(cached).length > 0) {
      // Delay slightly for socket setup
      setTimeout(() => {
        forceSyncOffline();
      }, 2500);
    }
  };

  const clearDesktopNotification = () => setDesktopNotification(null);

  return (
    <InspectionContext.Provider
      value={{
        currentUser,
        loadingAuth,
        isOnline,
        audits,
        alerts,
        pendingAudits,
        syncing,
        loginWithGoogle,
        logoutUser,
        submitAudit,
        resolveAlert,
        forceSyncOffline,
        desktopNotification,
        clearDesktopNotification
      }}
    >
      {children}
    </InspectionContext.Provider>
  );
};

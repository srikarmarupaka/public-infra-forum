import { useState, useEffect } from "react";
import { InspectionProvider, useInspection } from "./context/InspectionContext";
import Dashboard from "./components/Dashboard";
import AuditForm from "./components/AuditForm";
import AuditList from "./components/AuditList";
import { 
  Bus, 
  LayoutDashboard, 
  ClipboardCheck, 
  FolderSync, 
  LogOut, 
  LogIn, 
  Wifi, 
  WifiOff, 
  Clock, 
  CheckCircle,
  Bell,
  X,
  MapPin,
  Lock
} from "lucide-react";

type ActiveTab = "dashboard" | "form" | "ledger";

function ApplicationShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const { 
    currentUser, 
    loadingAuth, 
    isOnline, 
    loginWithGoogle, 
    logoutUser, 
    pendingAudits, 
    desktopNotification, 
    clearDesktopNotification 
  } = useInspection();

  // Clear visual push notification banners after 8 seconds
  useEffect(() => {
    if (desktopNotification) {
      const timer = setTimeout(() => {
        clearDesktopNotification();
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [desktopNotification]);

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text flex flex-col font-sans selection:bg-brand-orange selection:text-white">
      
      {/* Real-time Push Notification Simulation Banner */}
      {desktopNotification && (
        <div 
          className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md bg-brand-orange border-2 border-brand-border text-white p-4 rounded-none raw-shadow z-50 flex items-start gap-4 animate-slideIn"
          id="mock-push-notification-banner"
        >
          <div className="p-2 bg-white/20 rounded-none shrink-0">
            <Bell className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-mono font-bold text-white uppercase tracking-widest">
              ● URGENT BROADCAST
            </p>
            <p className="text-xs text-white font-bold leading-relaxed mt-1">{desktopNotification}</p>
          </div>
          <button 
            onClick={clearDesktopNotification}
            className="p-1 hover:bg-white/10 text-white rounded-none transition-colors self-start shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Agency Header Navigation Area */}
      <header className="sticky top-0 bg-brand-bg border-b-2 border-brand-border z-40 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          
          {/* Logo & Agency Identity */}
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-black tracking-tighter uppercase italic text-brand-text">
              Shelter.Audit
            </h1>
            <span className="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-40 font-mono">
              Field Ops v4.2
            </span>
          </div>

          {/* Navigation selectors (Clear and intuitive tabs) */}
          <nav className="flex items-center bg-brand-gray p-1 border-2 border-brand-border rounded-none self-center" id="nav-tabs">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`cursor-pointer px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-none ${
                activeTab === "dashboard"
                  ? "bg-brand-text text-brand-bg shadow-none"
                  : "text-brand-text/60 hover:text-brand-text hover:bg-brand-text/5"
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("form")}
              className={`cursor-pointer px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-none border-l-2 border-brand-border ${
                activeTab === "form"
                  ? "bg-brand-text text-brand-bg shadow-none"
                  : "text-brand-text/60 hover:text-brand-text hover:bg-brand-text/5"
              }`}
            >
              Audit Form
            </button>
            <button
              onClick={() => setActiveTab("ledger")}
              className={`cursor-pointer px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded-none border-l-2 border-brand-border ${
                activeTab === "ledger"
                  ? "bg-brand-text text-brand-bg shadow-none"
                  : "text-brand-text/60 hover:text-brand-text hover:bg-brand-text/5"
              }`}
            >
              Ledger
            </button>
          </nav>

          {/* User Sign-In & Offline State */}
          <div className="flex items-center justify-end gap-3.5 self-center">
            {/* Realtime Internet Connection Status */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-brand-gray border border-brand-border text-brand-text font-mono text-[10px] uppercase font-bold">
              <div className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-600" : "bg-brand-orange animate-pulse"}`}></div>
              <span>{isOnline ? "Sync Active" : "Local Store"}</span>
            </div>

            {loadingAuth ? (
              <span className="text-[10px] text-brand-text/40 font-mono">Verifying...</span>
            ) : currentUser ? (
              <div className="flex items-center gap-3 pl-3.5 border-l-2 border-brand-border">
                <div className="hidden sm:block text-right">
                  <p className="text-[11px] font-bold text-brand-text uppercase">{currentUser.displayName || "Field Inspector"}</p>
                  <p className="text-[9px] text-brand-text/60 font-mono">{currentUser.email}</p>
                </div>
                {currentUser.photoURL && (
                  <img 
                    referrerPolicy="no-referrer" 
                    src={currentUser.photoURL} 
                    alt="Inspector Profile" 
                    className="h-8 w-8 rounded-none border border-brand-border" 
                  />
                )}
                <button
                  onClick={logoutUser}
                  className="p-1.5 bg-brand-bg hover:bg-brand-orange hover:text-white border border-brand-border text-brand-text transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={loginWithGoogle}
                className="cursor-pointer bg-brand-text hover:bg-brand-orange text-brand-bg hover:text-white border-2 border-brand-border px-4 py-2 font-bold text-xs uppercase tracking-wider transition-colors rounded-none"
              >
                Sign In
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Primary view content loading */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Security / Sign In Barrier for inspection writes */}
        {!currentUser && activeTab === "form" ? (
          <div className="max-w-md mx-auto text-center py-16 px-8 bg-brand-bg border-2 border-brand-border rounded-none space-y-6 raw-shadow">
            <div className="p-4 bg-brand-orange/10 rounded-none text-brand-orange w-16 h-16 flex items-center justify-center mx-auto border border-brand-orange">
              <Lock className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold uppercase tracking-tight text-brand-text">Inspector Sign-In Required</h3>
              <p className="text-xs text-brand-text/75 leading-relaxed font-mono">
                To capture new field inspections, upload photographs, and sync compliant checks, you must authenticate. This protects agency asset accuracy.
              </p>
            </div>
            <button
              onClick={loginWithGoogle}
              className="cursor-pointer bg-brand-text hover:bg-brand-orange text-brand-bg hover:text-white font-bold border-2 border-brand-border px-6 py-2.5 text-xs uppercase tracking-widest transition-colors rounded-none w-full"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <div className="transition-all duration-300 transform">
            {activeTab === "dashboard" && <Dashboard />}
            {activeTab === "form" && <AuditForm onAuditSubmitted={() => setActiveTab("ledger")} />}
            {activeTab === "ledger" && <AuditList />}
          </div>
        )}

      </main>

      {/* Swiss styled minimal footer elements (No unrequested noise) */}
      <footer className="border-t-2 border-brand-border bg-brand-bg py-6 text-xs text-brand-text/60 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 font-mono">
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <span className="font-bold">MUNI System v4.2</span>
            <span className="text-brand-border/40">|</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> UTC Time ready</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
            <span>Secure Cloud Ledger</span>
            <span className="text-brand-border/40">|</span>
            <span>92% Batt</span>
            <div className="w-10 h-1 bg-brand-text/10 rounded-full overflow-hidden">
              <div className="w-[92%] h-full bg-green-500"></div>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <InspectionProvider>
      <ApplicationShell />
    </InspectionProvider>
  );
}

import { useState, useEffect } from "react";
import { InspectionProvider, useInspection } from "./context/InspectionContext";
import { APIProvider } from "@vis.gl/react-google-maps";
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
              <div className="flex items-center gap-3 pl-3.5 border-l-2 border-brand-border">
                <div className="hidden sm:block text-right">
                  <p className="text-[11px] font-bold text-brand-text uppercase">Guest Inspector</p>
                  <p className="text-[9px] text-brand-text/60 font-mono">Public Access</p>
                </div>
                <button
                  onClick={loginWithGoogle}
                  className="cursor-pointer bg-brand-text hover:bg-brand-orange text-brand-bg hover:text-white border-2 border-brand-border px-3 py-1.5 font-bold text-[10px] uppercase tracking-wider transition-colors rounded-none"
                >
                  Sign In (Optional)
                </button>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Primary view content loading */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="transition-all duration-300 transform">
          {activeTab === "dashboard" && <Dashboard />}
          {activeTab === "form" && <AuditForm onAuditSubmitted={() => setActiveTab("ledger")} />}
          {activeTab === "ledger" && <AuditList />}
        </div>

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

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

export default function App() {
  const [bypassKeyCheck, setBypassKeyCheck] = useState(() => {
    return sessionStorage.getItem("bypass_gmaps_check") === "true";
  });

  const handleBypass = () => {
    sessionStorage.setItem("bypass_gmaps_check", "true");
    setBypassKeyCheck(true);
  };

  if (!hasValidKey && !bypassKeyCheck) {
    return (
      <div className="min-h-screen bg-[#FDFCFB] flex items-center justify-center p-6 text-[#1A1A1A] font-sans selection:bg-[#FF5F1F] selection:text-white">
        <div className="max-w-xl w-full border-2 border-[#1A1A1A] p-8 md:p-12 bg-[#FDFCFB] raw-shadow-orange text-left space-y-6">
          <div className="flex items-center gap-2.5 text-[#FF5F1F]">
            <MapPin className="h-7 w-7 animate-bounce shrink-0" />
            <h2 className="text-xl md:text-2xl font-black italic uppercase tracking-tight">
              Google Maps Key Setup
            </h2>
          </div>
          
          <p className="text-xs md:text-sm font-medium leading-relaxed text-brand-text/80">
            This operation requires a Google Maps Platform API key to perform live, real-time Transit Nearby searches & accurate distance mapping directly from Google's database.
          </p>

          <div className="space-y-4 font-sans text-xs bg-[#E5E5E1] p-5 border-2 border-brand-border">
            <p className="font-black uppercase tracking-wider text-brand-text/60">
              Setup Instructions:
            </p>
            <div className="space-y-3 font-medium">
              <div>
                <span className="font-black font-mono text-[#FF5F1F]">01. </span>
                <a 
                  href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="font-bold underline hover:text-[#FF5F1F]"
                >
                  Create an API Key from Google Maps Cloud Console
                </a>
              </div>
              <div>
                <span className="font-black font-mono text-[#FF5F1F]">02. </span>
                Open the <strong className="font-black uppercase">Settings panel</strong> in AI Studio (gear icon, top-right corner of the window).
              </div>
              <div>
                <span className="font-black font-mono text-[#FF5F1F]">03. </span>
                Enter <code className="font-mono bg-white/60 px-1 py-0.5 border border-brand-border text-[11px] font-bold">GOOGLE_MAPS_PLATFORM_KEY</code> as the secret key name.
              </div>
              <div>
                <span className="font-black font-mono text-[#FF5F1F]">04. </span>
                Paste your secret API key as the value, press Enter to submit, and the application will live-rebuild automatically.
              </div>
            </div>
          </div>

          <p className="text-[10px] text-brand-text/50 font-mono italic leading-normal">
            * AIS secrets are injected safely at build time. There is no need to manually reload the page after submission.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <a 
              href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais" 
              target="_blank" 
              rel="noopener noreferrer"
              className="cursor-pointer text-center flex-1 bg-[#1A1A1A] hover:bg-[#FF5F1F] text-white border-2 border-brand-border px-5 py-3 font-bold text-xs uppercase tracking-wider transition-colors rounded-none font-mono"
            >
              Get Maps API Key ↗
            </a>
            <button
              onClick={handleBypass}
              className="cursor-pointer text-center flex-1 bg-[#E5E5E1] hover:bg-white text-brand-text border-2 border-brand-border px-5 py-3 font-bold text-xs uppercase tracking-wider transition-all rounded-none font-mono duration-150 active:translate-y-0.5"
            >
              Sandbox Offline Mode
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <InspectionProvider>
      <APIProvider apiKey={API_KEY} version="weekly" libraries={["places", "geometry"]}>
        <ApplicationShell />
      </APIProvider>
    </InspectionProvider>
  );
}

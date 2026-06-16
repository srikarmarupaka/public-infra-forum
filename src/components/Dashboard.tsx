import { useInspection } from "../context/InspectionContext";
import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";
import { 
  CheckCircle, 
  AlertTriangle, 
  Settings, 
  Activity, 
  Navigation, 
  Sparkles, 
  ShieldAlert,
  Clock,
  ThumbsUp,
  MapPin,
  RefreshCw
} from "lucide-react";

export default function Dashboard() {
  const { audits, alerts, isOnline, resolveAlert, syncing, forceSyncOffline, pendingAudits } = useInspection();
  const [filterRoute, setFilterRoute] = useState("all");

  // Filter routes selection
  const routesList = Array.from(new Set(audits.map((a) => a.route))).filter(Boolean);

  const filteredAudits = audits.filter(
    (a) => filterRoute === "all" || a.route === filterRoute
  );

  // 1. Calculate Core KPI Cards
  const totalAudits = filteredAudits.length;
  
  const urgentAudits = filteredAudits.filter((a) => a.status === "urgent_action").length;
  const minorIssuesAudits = filteredAudits.filter((a) => a.status === "minor_issues").length;
  const passedAudits = filteredAudits.filter((a) => a.status === "passed").length;

  const compliantCount = filteredAudits.filter((a) => a.accessibility === "compliant").length;
  const partialCount = filteredAudits.filter((a) => a.accessibility === "partial").length;
  const nonCompliantCount = filteredAudits.filter((a) => a.accessibility === "non_compliant").length;

  const adacomplianceRate = totalAudits > 0 
    ? Math.round(((compliantCount + (partialCount * 0.5)) / totalAudits) * 100) 
    : 100;

  const excellentClean = filteredAudits.filter((a) => a.cleanliness === "excellent").length;
  const fairClean = filteredAudits.filter((a) => a.cleanliness === "fair").length;
  const poorClean = filteredAudits.filter((a) => a.cleanliness === "poor").length;

  // 2. Prepare Recharts Datasets
  // Dataset A: Maintenance Status Shares
  const statusData = [
    { name: "Full Clear", value: passedAudits, color: "#10b981" }, // emerald
    { name: "Minor Repairs", value: minorIssuesAudits, color: "#f59e0b" }, // amber
    { name: "Urgent Actions", value: urgentAudits, color: "#ef4444" } // red
  ].filter(d => d.value > 0);

  // Dataset B: Cleanliness Distribution
  const cleanlinessData = [
    { name: "Excellent", count: excellentClean },
    { name: "Fair", count: fairClean },
    { name: "Poor", count: poorClean }
  ];

  // Dataset C: General Accessibility Status Split
  const accessibilityData = [
    { name: "ADA Compliant", value: compliantCount, color: "#0ea5e9" }, // sky
    { name: "Partial Compl.", value: partialCount, color: "#ac52f2" }, // purple
    { name: "Non-Compliant", value: nonCompliantCount, color: "#64748b" } // slate
  ].filter(d => d.value > 0);

  // Dataset D: Historical audit timeline trends grouped by Route
  const routeDistribution = Array.from(
    filteredAudits.reduce((acc, audit) => {
      const existing = acc.get(audit.route) || { route: audit.route, audits: 0, pending: 0, actions: 0 };
      existing.audits += 1;
      if (audit.status === "urgent_action") {
        existing.actions += 1;
      }
      acc.set(audit.route, existing);
      return acc;
    }, new Map<string, any>()).values()
  );

  // Standard agency notifications
  const openAlerts = alerts.filter(al => al.status === "open");

  return (
    <div id="dashboard-view" className="space-y-8 text-brand-text">
      {/* Synchronization Banner for offline cache upload */}
      {pendingAudits.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-brand-orange text-white border-2 border-brand-border rounded-none raw-shadow animate-pulse" id="sync-banner">
          <div className="flex items-center gap-3">
            <span className="flex h-3.5 w-3.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-brand-bg"></span>
            </span>
            <div>
              <p className="text-sm font-bold uppercase tracking-wider">
                Offline Field Audits Pending Sync ({pendingAudits.length} reports)
              </p>
              <p className="text-xs text-white/90 font-mono mt-0.5">
                Saved in local sandbox storage. Ready to pipeline to primary servers.
              </p>
            </div>
          </div>
          <button
            onClick={forceSyncOffline}
            disabled={syncing || !isOnline}
            className={`cursor-pointer px-4 py-2 text-xs font-bold uppercase tracking-wider border-2 border-brand-border rounded-none transition-colors ${
              isOnline 
                ? "bg-brand-bg text-brand-text hover:bg-brand-gray" 
                : "bg-brand-gray/60 text-brand-text/40 cursor-not-allowed"
            }`}
          >
            {syncing ? (
              <span className="flex items-center gap-2">
                <RefreshCw className="animate-spin h-3.5 w-3.5" /> Synchronizing...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <RefreshCw className="h-3.5 w-3.5" /> Sync Data Online
              </span>
            )}
          </button>
        </div>
      )}

      {/* Primary Dashboard Controls */}
      <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-4 pb-4 border-b-2 border-brand-border">
        <div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-brand-text opacity-50 mb-1">compliance center</div>
          <h2 className="text-3xl font-light tracking-tight text-brand-text">
            Transit Shelter <span className="font-bold italic">Compliance Metrics</span>
          </h2>
          <p className="text-sm italic text-brand-text/70 mt-1">
            Structural integrity, sanitation logs, and Title II ADA compliance levels.
          </p>
        </div>

        {/* Route Filter Dropdown */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <span className="text-xs text-brand-text font-bold font-mono uppercase tracking-wider">Filter Route:</span>
          <select
            value={filterRoute}
            onChange={(e) => setFilterRoute(e.target.value)}
            className="bg-brand-bg border-2 border-brand-border text-brand-text text-xs rounded-none px-3 py-1.5 focus:outline-none focus:border-brand-orange font-bold uppercase tracking-wider cursor-pointer"
          >
            <option value="all">All Transit Routes</option>
            {routesList.map((route) => (
              <option key={route} value={route}>
                {route}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Core Analytic Metric Squares */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" id="dashboard-widgets-grid">
        <div 
          className="bg-brand-bg border-2 border-brand-border rounded-none p-5 raw-shadow hover:translate-x-[-2px] hover:translate-y-[-2px] hover:raw-shadow-orange transition-all duration-200 flex flex-col justify-between" 
          id="widget-total-audits"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-brand-text/60 uppercase tracking-widest">Audits Captured</span>
            <div className="p-1.5 bg-brand-gray border border-brand-border text-brand-text">
              <CheckCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-4xl font-extrabold tracking-tighter text-brand-text">{totalAudits}</span>
            <span className="text-[10px] text-brand-text/50 uppercase ml-2 font-mono font-bold">active records</span>
          </div>
        </div>

        <div 
          className={`border-2 border-brand-border rounded-none p-5 raw-shadow hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all duration-200 flex flex-col justify-between ${
            openAlerts.length > 0 
              ? "bg-brand-orange text-white raw-shadow-orange" 
              : "bg-brand-bg text-brand-text hover:raw-shadow-orange"
          }`}
          id="widget-urgent-actions"
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${openAlerts.length > 0 ? "text-white" : "text-brand-text/60"}`}>Active Alerts</span>
            <div className={`p-1.5 border ${openAlerts.length > 0 ? "bg-white/20 border-white text-white animate-pulse" : "bg-brand-gray border-brand-border text-brand-text"}`}>
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-4xl font-extrabold tracking-tighter">{openAlerts.length}</span>
            <span className={`text-[10px] uppercase ml-2 font-mono font-bold ${openAlerts.length > 0 ? "text-white/80" : "text-brand-text/50"}`}>faults open</span>
          </div>
        </div>

        <div 
          className="bg-brand-bg border-2 border-brand-border rounded-none p-5 raw-shadow hover:translate-x-[-2px] hover:translate-y-[-2px] hover:raw-shadow-orange transition-all duration-200 flex flex-col justify-between" 
          id="widget-ada-compliance"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-brand-text/60 uppercase tracking-widest">ADA Accessibility</span>
            <div className="p-1.5 bg-brand-gray border border-brand-border text-brand-text">
              <Navigation className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-4xl font-extrabold tracking-tighter text-brand-text">{adacomplianceRate}%</span>
            <span className="text-[10px] text-brand-text/50 uppercase ml-2 font-mono font-bold">average score</span>
          </div>
        </div>

        <div 
          className="bg-brand-bg border-2 border-brand-border rounded-none p-5 raw-shadow hover:translate-x-[-2px] hover:translate-y-[-2px] hover:raw-shadow-orange transition-all duration-200 flex flex-col justify-between" 
          id="widget-clean-performance"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-brand-text/60 uppercase tracking-widest">Excellent Hygiene</span>
            <div className="p-1.5 bg-brand-gray border border-brand-border text-brand-text">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-4xl font-extrabold tracking-tighter text-brand-text">
              {totalAudits > 0 ? Math.round((excellentClean / totalAudits) * 100) : 100}%
            </span>
            <span className="text-[10px] text-brand-text/50 uppercase ml-2 font-mono font-bold">high cleanliness rating</span>
          </div>
        </div>
      </div>

      {/* Main Charts & Visualization Panel (Recharts Section) */}
      {totalAudits > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart 1: Maintenance Fault Status Ratio */}
          <div className="bg-[#E5E5E1] border-2 border-brand-border rounded-none p-6 flex flex-col justify-between min-h-[350px] raw-shadow">
            <div>
              <h3 className="text-md font-bold uppercase tracking-wider text-brand-text">Repair Assessments</h3>
              <p className="text-xs italic text-brand-text/70 mt-1">Physical shelter parameters status ratio.</p>
            </div>
            <div className="h-52 mt-4 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#1A1A1A" strokeWidth={1.5} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#FDFCFB", border: "2px solid #1A1A1A", borderRadius: "0px", fontFamily: "monospace", fontSize: "11px" }}
                    itemStyle={{ color: "#1A1A1A" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-4 text-[10px] font-mono font-bold mt-2">
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 border border-brand-border bg-[#1A1A1A]"></div><span className="text-brand-text">Passed</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 border border-brand-border bg-[#E5E5E1]"></div><span className="text-brand-text">Minor</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 border border-brand-border bg-[#FF5F1F]"></div><span className="text-brand-text">Urgent</span></div>
            </div>
          </div>

          {/* Chart 2: Cleanliness Scores */}
          <div className="bg-[#E5E5E1] border-2 border-brand-border rounded-none p-6 min-h-[350px] raw-shadow">
            <h3 className="text-md font-bold uppercase tracking-wider text-brand-text">Cleanliness & Hygiene</h3>
            <p className="text-xs italic text-brand-text/70 mt-1">Audit density sorted by sanitary rating.</p>
            <div className="h-52 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cleanlinessData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#1A1A1A" strokeOpacity={0.15} />
                  <XAxis dataKey="name" stroke="#1A1A1A" fontSize={10} tickLine={true} className="font-mono font-bold" />
                  <YAxis stroke="#1A1A1A" fontSize={10} tickLine={true} allowDecimals={false} className="font-mono font-bold" />
                  <Tooltip 
                    cursor={{ fill: "rgba(26, 26, 26, 0.08)" }}
                    contentStyle={{ backgroundColor: "#FDFCFB", border: "2px solid #1A1A1A", borderRadius: "0px", fontFamily: "monospace", fontSize: "11px" }}
                  />
                  <Bar dataKey="count" fill="#FF5F1F" stroke="#1A1A1A" strokeWidth={1.5} barSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[9px] text-center text-brand-text/60 font-mono font-bold mt-4 uppercase tracking-widest">standardised municipal scale</p>
          </div>

          {/* Chart 3: Accessibility Distribution */}
          <div className="bg-[#E5E5E1] border-2 border-brand-border rounded-none p-6 flex flex-col justify-between min-h-[350px] raw-shadow">
            <div>
              <h3 className="text-md font-bold uppercase tracking-wider text-brand-text">ADA Compliance Split</h3>
              <p className="text-xs italic text-brand-text/70 mt-1">Inspections grouping by Title II compliance status.</p>
            </div>
            <div className="h-52 mt-4 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={accessibilityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {accessibilityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#1A1A1A" strokeWidth={1.5} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#FDFCFB", border: "2px solid #1A1A1A", borderRadius: "0px", fontFamily: "monospace", fontSize: "11px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-4 text-[10px] font-mono font-bold mt-2 flex-wrap">
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 border border-brand-border bg-[#1A1A1A]"></div><span className="text-brand-text">Compliant</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 border border-brand-border bg-[#FF5F1F]"></div><span className="text-brand-text">Partial</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 border border-brand-border bg-[#8E8E89]"></div><span className="text-brand-text">Non-Compl.</span></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center border-2 border-dashed border-brand-border bg-brand-gray/30 text-brand-text">
          <Activity className="h-10 w-10 mx-auto text-brand-orange mb-3" />
          <p className="text-sm font-bold uppercase tracking-wider">No audit reports registered in the database.</p>
          <p className="text-xs italic text-brand-text/50 mt-1">Select the 'Audit Form' menu block to submit your initial field inspection.</p>
        </div>
      )}

      {/* Critical Alerts & Repairs Management Feed Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" id="urgent-alerts-container">
        {/* Urgent Repair Feeds */}
        <div className="bg-brand-bg border-2 border-brand-border rounded-none p-6 flex flex-col justify-start raw-shadow">
          <div className="flex items-center justify-between border-b-2 border-brand-border pb-4 mb-4">
            <h3 className="text-md font-bold uppercase tracking-wider text-brand-text flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-brand-orange animate-pulse" />
              Active Urgent Work Orders
            </h3>
            <span className="px-2 py-0.5 border border-brand-border bg-brand-orange text-white text-[9px] font-mono font-bold uppercase tracking-wider">
              Priority A
            </span>
          </div>

          {openAlerts.length > 0 ? (
            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1" id="alerts-scrolling-box">
              {openAlerts.map((alert) => (
                <div 
                  key={alert.id}
                  className="p-4 rounded-none bg-brand-orange/10 border-2 border-brand-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all"
                  id={`alert-row-${alert.id}`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-brand-text uppercase tracking-tight">{alert.shelterName}</h4>
                      <span className="px-1.5 py-0.5 border border-brand-border bg-brand-gray text-[9px] text-brand-text font-mono font-bold">{alert.route}</span>
                    </div>
                    <p className="text-xs font-bold text-brand-orange mt-1">⚠️ {alert.issue}</p>
                    <div className="flex items-center gap-4 text-[10px] text-brand-text/60 font-mono mt-2 pt-1 border-t border-brand-border/10">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(alert.createdAt).toLocaleTimeString()}</span>
                      <span>ID: {alert.shelterId}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="cursor-pointer shrink-0 px-4 py-2 bg-brand-text text-brand-bg hover:bg-brand-orange hover:text-white border-2 border-brand-border font-bold uppercase text-[9px] tracking-wider transition-colors rounded-none"
                  >
                    Resolve Order
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-center text-brand-text/60">
              <ThumbsUp className="h-10 w-10 text-brand-text/40 mb-3" />
              <p className="text-sm font-bold uppercase tracking-wider text-brand-text">All Shelters Secure</p>
              <p className="text-xs italic mt-1 pb-4">No critical physical barriers or urgent repairs currently pending.</p>
            </div>
          )}
        </div>

        {/* Spatial Inspector Locations Plotter (Geographical visual mapping placeholder) */}
        <div className="bg-brand-bg border-2 border-brand-border rounded-none p-6 flex flex-col justify-between raw-shadow">
          <div>
            <h3 className="text-md font-bold uppercase tracking-wider text-brand-text flex items-center gap-2">
              <MapPin className="h-5 w-5 text-brand-orange" />
              Field Telemetry Mapping
            </h3>
            <p className="text-xs italic text-brand-text/70 mt-1">
              Active GPS coordinates pinned during shelter audits.
            </p>
          </div>

          {/* Clean Mock Map Canvas */}
          <div className="h-64 mt-4 bg-brand-bg rounded-none border-2 border-brand-border relative overflow-hidden flex items-center justify-center font-mono">
            {/* Design theme background pattern - clean structural grid */}
            <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#1a1a1a_2px,transparent_2px)] [background-size:20px_20px] bg-[#E5E5E1]"></div>
            
            {/* Simulated Vector Map structural street lines matching theme */}
            <svg className="absolute inset-0 w-full h-full text-brand-border/20" preserveAspectRatio="none">
              <path d="M 0,40 L 600,40 M 150,0 L 150,400 M 0,210 L 600,210 M 80,0 C 130,130 330,130 380,400" stroke="currentColor" strokeWidth="2.5" fill="none" />
              <path d="M 0,110 L 600,110 M 350,0 L 350,400" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" fill="none" />
            </svg>

            {/* Pins placement */}
            {filteredAudits.map((a) => {
              if (!a.location) return null;
              // Map latitude/longitude offsets into visual percentages for placement
              const xPercent = 30 + Math.abs((a.location.lng + 122.42) * 850) % 50;
              const yPercent = 20 + Math.abs((a.location.lat - 37.75) * 850) % 65;
              
              const statusColor = 
                a.status === "passed" ? "bg-brand-text" :
                a.status === "minor_issues" ? "bg-brand-gray border-brand-border" : "bg-brand-orange";

              return (
                <div 
                  key={a.id}
                  className="absolute cursor-pointer group"
                  style={{ left: `${xPercent}%`, top: `${yPercent}%` }}
                >
                  <span className="flex h-4.5 w-4.5 relative">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${statusColor === "bg-brand-orange" ? "bg-brand-orange" : "bg-brand-text"} opacity-65`}></span>
                    <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${statusColor} border border-brand-border shadow-md`}></span>
                  </span>
                  
                  {/* Floating tooltip hover cards */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-6 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-brand-bg border-2 border-brand-border text-[9px] text-[#1A1A1A] font-bold rounded-none p-2.5 whitespace-nowrap z-30 raw-shadow-sm font-mono">
                    <p className="uppercase tracking-tight font-black">{a.shelterName}</p>
                    <p className="text-[#1A1A1A]/70 text-[8px]">Lat: {a.location.lat.toFixed(4)} • Lng: {a.location.lng.toFixed(4)}</p>
                    <p className="text-brand-orange uppercase text-[8px] tracking-widest mt-0.5">{a.status.replace("_", " ")}</p>
                  </div>
                </div>
              );
            })}

            {/* Center Hub Indicator */}
            <div className="absolute flex flex-col items-center justify-center p-3.5 bg-brand-bg border-2 border-brand-border rounded-none text-center max-w-[210px] raw-shadow z-20 font-sans">
              <Navigation className="h-4.5 w-4.5 text-brand-orange mb-1" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Coverage Zone</p>
              <p className="text-[9px] italic text-[#1A1A1A]/70 mt-1">Plotting {filteredAudits.filter(f => f.location).length} telemetry points.</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] text-brand-text/50 mt-3 font-mono font-bold">
            <span>MUNICIPAL ENCRYPTED CACHE</span>
            <span>WGS 84 GEOID COMPLIANT</span>
          </div>
        </div>
      </div>
    </div>
  );
}

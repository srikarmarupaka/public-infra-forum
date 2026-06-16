import { useState } from "react";
import { useInspection } from "../context/InspectionContext";
import { 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  MapPin, 
  Calendar, 
  User, 
  Check, 
  AlertTriangle, 
  AlertCircle,
  Sparkles,
  Search,
  Cloud,
  FileSpreadsheet
} from "lucide-react";
import { doc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { playSuccessSound } from "../utils/audio";

export default function AuditList() {
  const { audits, pendingAudits, currentUser, isOnline } = useInspection();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Combine online synced audits and local pending ones for complete user-facing insight
  const allAudits = [...pendingAudits.map(pa => ({ ...pa, isPending: true })), ...audits.map(a => ({ ...a, isPending: false }))];

  const handleToggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleDeleteAudit = async (id: string) => {
    if (window.confirm("Are you sure you want to permanently delete this audit record?")) {
      try {
        if (!isOnline) {
          alert("Internet connection required to delete elements.");
          return;
        }
        await deleteDoc(doc(db, "audits", id));
        playSuccessSound();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `audits/${id}`);
      }
    }
  };

  // Filters logic
  const filtered = allAudits.filter((a) => {
    const matchesSearch = 
      a.shelterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.shelterId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.route.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.inspectorEmail.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || a.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div id="audit-ledger-section" className="space-y-6 text-brand-text font-sans">
      {/* Filtering inputs controls header */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 bg-brand-bg border-2 border-brand-border rounded-none">
        <div className="flex-1 relative flex items-center">
          <Search className="absolute left-3.5 h-4.5 w-4.5 text-brand-text/40 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by shelter asset, route, or inspector..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-sm rounded-none pl-10 pr-4 py-2 focus:outline-none focus:border-brand-orange font-bold font-mono"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-brand-text/70 font-bold uppercase tracking-wider whitespace-nowrap">Filter Tier:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-brand-bg border-2 border-brand-border text-brand-text text-xs font-bold rounded-none px-3 py-2 focus:outline-none focus:border-brand-orange cursor-pointer"
          >
            <option value="all">ALL CONDITIONS</option>
            <option value="passed">Passed Checks</option>
            <option value="minor_issues">Minor Issues</option>
            <option value="urgent_action">Urgent Actions</option>
          </select>
        </div>
      </div>

      {/* Primary list mapping container */}
      <div className="space-y-4" id="ledger-audits-list-holder">
        {filtered.length > 0 ? (
          filtered.map((audit) => {
            const isExpanded = expandedId === audit.id;

            // Compute status visual chips
            const statusStyle = 
              audit.status === "passed"
                ? { bg: "bg-brand-text text-brand-bg border-brand-border", text: "text-brand-bg", label: "PASSED", icon: Check }
                : audit.status === "minor_issues"
                ? { bg: "bg-brand-gray text-brand-text border-brand-border", text: "text-brand-text", label: "MINOR", icon: AlertTriangle }
                : { bg: "bg-brand-orange text-white border-brand-border", text: "text-white font-bold", label: "URGENT", icon: AlertCircle };

            const StatusIcon = statusStyle.icon;

            return (
              <div 
                key={audit.id}
                className={`bg-brand-bg border-2 rounded-none overflow-hidden transition-all duration-150 ${
                  isExpanded ? "border-brand-border raw-shadow" : "border-brand-border hover:translate-x-0.5"
                }`}
                id={`audit-card-${audit.id}`}
              >
                {/* Collapsed view banner */}
                <div 
                  onClick={() => handleToggleExpand(audit.id)}
                  className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-brand-gray/40"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-black text-brand-text bg-brand-gray px-2 py-0.5 border border-brand-border">
                        {audit.shelterId}
                      </span>
                      <h4 className="text-sm font-black text-brand-text tracking-tight uppercase">{audit.shelterName}</h4>
                      {audit.isPending && (
                        <span className="px-2 py-0.5 bg-brand-orange text-white text-[9px] font-mono font-bold uppercase tracking-widest animate-pulse">
                          PENDING SYNC
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-6 text-[11px] text-brand-text/60 font-mono flex-wrap pt-0.5">
                      <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-brand-orange" /> {new Date(audit.createdAt).toLocaleDateString()} {new Date(audit.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-brand-orange" /> {audit.inspectorEmail}</span>
                      <span className="px-2 py-0.5 bg-brand-text text-brand-bg text-[9px] font-bold uppercase tracking-widest">{audit.route}</span>
                    </div>
                  </div>

                  {/* Badges & expansion indicators */}
                  <div className="flex items-center gap-3.5 justify-between sm:justify-end shrink-0">
                    <div className={`flex items-center gap-1.5 border px-3 py-1 text-xs font-black uppercase tracking-wider ${statusStyle.bg} ${statusStyle.text}`}>
                      <StatusIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>{statusStyle.label}</span>
                    </div>

                    <button className="p-2 bg-brand-bg border-2 border-brand-border text-brand-text hover:bg-brand-gray transition-colors">
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded details container */}
                {isExpanded && (
                  <div className="px-5 pb-6 pt-4 border-t-2 border-brand-border bg-brand-bg space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Sub-Checklist Column */}
                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] font-mono font-black text-brand-orange uppercase tracking-widest">Inspection Elements</p>
                          <div className="mt-2 text-xs space-y-2 border-2 border-brand-border bg-brand-gray p-4 rounded-none">
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Glass side panels</span>
                              <span className={audit.panelsIntact ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.panelsIntact ? "INTACT" : "DAMAGED"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Foundation base</span>
                              <span className={audit.structureIntact ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.structureIntact ? "INTACT" : "SHIFTED / DAMAGED"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Seating benches</span>
                              <span className={audit.seatingFunctional ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.seatingFunctional ? "SECURED" : "BROKEN"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Solar active lamps</span>
                              <span className="text-brand-text font-black text-[10px] uppercase">{audit.lightingFunctional}</span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Containers / Trash box</span>
                              <span className={audit.trashCanPresent ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.trashCanPresent ? "CLEARED" : "OVERFLOW"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 font-medium">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Route Schedule signage</span>
                              <span className={audit.schedulePresent ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.schedulePresent ? "UPDATED" : "MISSING"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* ADA Accessibility */}
                        <div>
                          <p className="text-[10px] font-mono font-black text-brand-orange uppercase tracking-widest">ADA Accessibility review</p>
                          <div className="mt-2 text-xs space-y-2 border-2 border-brand-border bg-brand-gray p-4 rounded-none">
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Boarding clearance space (30"x48")</span>
                              <span className={audit.wheelchairSpaceClear ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.wheelchairSpaceClear ? "COMPLIANT" : "FAIL"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Linked access ramp grade</span>
                              <span className={audit.sidewalkRampFunctional ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.sidewalkRampFunctional ? "COMPLIANT" : "HAZARD"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 border-b border-brand-border/20">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Curb dome warning strips</span>
                              <span className="text-brand-text font-black text-[10px] uppercase">{audit.tactileWarningsPresent}</span>
                            </div>
                            <div className="flex justify-between items-center py-1.5 font-medium">
                              <span className="text-brand-text/70 uppercase text-[10px] font-bold">Touch/Braille plates</span>
                              <span className={audit.brailleSignagePresent ? "text-brand-text font-black text-[10px]" : "text-brand-orange font-black text-[10px]"}>
                                {audit.brailleSignagePresent ? "PRESENT" : "ABSENT"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Details & Photos Column */}
                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] font-mono font-black text-brand-orange uppercase tracking-widest">Overall Audit Parameters</p>
                          <div className="mt-2 p-4 bg-brand-bg border-2 border-brand-border rounded-none space-y-3.5 text-xs">
                            <div className="grid grid-cols-2 gap-4 text-center font-bold font-mono">
                              <div className="p-2 bg-brand-gray border border-brand-border">
                                <p className="text-[9px] text-brand-text/50 uppercase">HYGIENE</p>
                                <p className="text-brand-text mt-1 uppercase text-xs font-black">{audit.cleanliness}</p>
                              </div>
                              <div className="p-2 bg-brand-gray border border-brand-border">
                                <p className="text-[9px] text-brand-text/50 uppercase">ACCESSIBILITY</p>
                                <p className="text-brand-text mt-1 uppercase text-xs font-black">{audit.accessibility.replace("_", " ")}</p>
                              </div>
                            </div>
                            
                            <div>
                              <p className="text-[10px] text-brand-text uppercase font-bold mb-1.5 flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-brand-orange" /> Comments & Observations</p>
                              <p className="p-3 bg-brand-gray border border-brand-border text-brand-text leading-relaxed max-h-[120px] overflow-y-auto italic text-xs font-medium">
                                {audit.comments || "No notes registered by inspector."}
                              </p>
                            </div>

                            {/* Geo Location coordinates plot */}
                            {audit.location && (
                              <div className="flex items-center gap-2.5 p-2.5 bg-brand-gray border border-brand-border text-brand-text text-xs rounded-none">
                                <MapPin className="h-4.5 w-4.5 text-brand-orange shrink-0" />
                                <div>
                                  <p className="text-[9px] uppercase font-bold text-brand-text/50">GNSS Coordinates plotted</p>
                                  <p className="font-mono text-[10px] font-bold text-brand-text mt-0.5">Lat: {audit.location.lat.toFixed(6)} | Lng: {audit.location.lng.toFixed(6)}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Associated Photos Grid */}
                        {audit.photos && audit.photos.length > 0 && (
                          <div>
                            <p className="text-[10px] font-mono font-black text-brand-text uppercase tracking-widest mb-2">Photographic Proof ({audit.photos.length})</p>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                              {audit.photos.map((src, idx) => (
                                <a 
                                  key={idx} 
                                  href={src} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="relative group rounded-none overflow-hidden aspect-square border border-brand-border bg-brand-gray"
                                >
                                  <img referrerPolicy="no-referrer" src={src} alt="Inspect details" className="object-cover w-full h-full hover:scale-102 transition-transform duration-100" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Audit operations actions */}
                        <div className="pt-2 flex justify-end">
                          <button
                            onClick={() => handleDeleteAudit(audit.id)}
                            disabled={!currentUser || audit.isPending}
                            className={`cursor-pointer text-xs font-bold uppercase tracking-wider px-4 py-2 border-2 transition-colors rounded-none ${
                              currentUser && !audit.isPending
                                ? "bg-brand-orange hover:bg-neutral-800 text-white border-brand-border"
                                : "bg-brand-gray text-brand-text/30 border-brand-border/30 cursor-not-allowed"
                            }`}
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0 inline mr-1" />
                            Delete Permanent Record
                          </button>
                        </div>

                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-16 text-center border-2 border-dashed border-brand-border rounded-none bg-brand-bg text-brand-text">
            <Search className="h-10 w-10 mx-auto text-brand-text/40 mb-2.5" />
            <p className="text-sm font-black uppercase tracking-wider">No Record Matches Current Selection</p>
            <p className="text-xs text-brand-text/60 mt-1">Refine your lookups or reset the condition tier.</p>
          </div>
        )}
      </div>
    </div>
  );
}

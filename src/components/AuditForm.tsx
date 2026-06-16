import React, { useState, useEffect, useRef } from "react";
import { useInspection } from "../context/InspectionContext";
import { PREDEFINED_SHELTERS } from "../utils/shelters";
import { 
  Camera, 
  Trash2, 
  Navigation, 
  Wifi, 
  WifiOff, 
  Save, 
  CheckSquare, 
  Clipboard, 
  Sparkles, 
  Accessibility,
  Info
} from "lucide-react";

export default function AuditForm({ onAuditSubmitted }: { onAuditSubmitted: () => void }) {
  const { isOnline, submitAudit } = useInspection();

  // 1. Core Form States
  const [selectedShelterId, setSelectedShelterId] = useState(PREDEFINED_SHELTERS[0].id);
  const [isCustomShelter, setIsCustomShelter] = useState(false);
  const [shelterId, setShelterId] = useState(PREDEFINED_SHELTERS[0].id);
  const [shelterName, setShelterName] = useState(PREDEFINED_SHELTERS[0].name);
  const [route, setRoute] = useState(PREDEFINED_SHELTERS[0].route);

  // 2. Checklist States
  const [structureIntact, setStructureIntact] = useState(true);
  const [panelsIntact, setPanelsIntact] = useState(true);
  const [lightingFunctional, setLightingFunctional] = useState<"yes" | "no" | "na">("yes");
  const [seatingFunctional, setSeatingFunctional] = useState(true);
  const [trashCanPresent, setTrashCanPresent] = useState(true);
  const [schedulePresent, setSchedulePresent] = useState(true);

  // 3. Accessibility States (ADA compliance)
  const [wheelchairSpaceClear, setWheelchairSpaceClear] = useState(true);
  const [sidewalkRampFunctional, setSidewalkRampFunctional] = useState(true);
  const [tactileWarningsPresent, setTactileWarningsPresent] = useState<"yes" | "no" | "na">("yes");
  const [brailleSignagePresent, setBrailleSignagePresent] = useState(true);

  // 4. Score Metrics
  const [status, setStatus] = useState<"passed" | "minor_issues" | "urgent_action">("passed");
  const [accessibility, setAccessibility] = useState<"compliant" | "partial" | "non_compliant">("compliant");
  const [cleanliness, setCleanliness] = useState<"excellent" | "fair" | "poor">("excellent");

  // 5. Locations Telemetry
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [fetchingGps, setFetchingGps] = useState(false);

  // 6. Media Photo Attachments (Base64)
  const [photos, setPhotos] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Automatically update fields when predefined shelter selection changes
  useEffect(() => {
    if (!isCustomShelter) {
      const match = PREDEFINED_SHELTERS.find((s) => s.id === selectedShelterId);
      if (match) {
        setShelterId(match.id);
        setShelterName(match.name);
        setRoute(match.route);
        setLatitude(match.defaultLocation.lat);
        setLongitude(match.defaultLocation.lng);
        setAccuracy(5); // Default accuracy reference
        setGpsError(null);
      }
    } else {
      setShelterId("");
      setShelterName("");
      setRoute("");
      setLatitude(null);
      setLongitude(null);
      setAccuracy(null);
    }
  }, [selectedShelterId, isCustomShelter]);

  // Request browser Geolocation
  const fetchGeolocation = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser");
      return;
    }

    setFetchingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setAccuracy(Math.round(pos.coords.accuracy));
        setFetchingGps(false);
      },
      (err) => {
        console.warn("GPS acquire fault:", err);
        setGpsError(`GPS failed: ${err.message}. Manual entry fallback.`);
        setFetchingGps(false);
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 0 }
    );
  };

  // Initial Geolocation fetch on Custom Shelter selection
  useEffect(() => {
    if (isCustomShelter) {
      fetchGeolocation();
    }
  }, [isCustomShelter]);

  // Convert File to base64 helper
  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Only raster pictures/photos are accepted.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setPhotos((prev) => [...prev, reader.result as string].slice(0, 10)); // Max 10 photos limit
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop File Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach((file) => processFile(file as File));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach((file) => processFile(file as File));
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit complete audit report
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!shelterId.trim() || !shelterName.trim() || !route.trim()) {
      alert("Please ensure the Shelter ID, Shelter Name, and Route are completed.");
      return;
    }

    setSubmitting(true);

    const locationObj = latitude && longitude ? { lat: latitude, lng: longitude, accuracy: accuracy || undefined } : null;

    try {
      await submitAudit({
        id: `AD-${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
        shelterId: shelterId.trim(),
        shelterName: shelterName.trim(),
        route: route.trim(),
        structureIntact,
        panelsIntact,
        lightingFunctional,
        seatingFunctional,
        trashCanPresent,
        schedulePresent,
        wheelchairSpaceClear,
        sidewalkRampFunctional,
        tactileWarningsPresent,
        brailleSignagePresent,
        status,
        accessibility,
        cleanliness,
        photos,
        location: locationObj,
        comments: comments.trim()
      });

      // Clear local states
      setComments("");
      setPhotos([]);
      onAuditSubmitted();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-brand-bg border-2 border-brand-border rounded-none p-6 md:p-8 raw-shadow text-brand-text font-sans" id="audit-form-element">
      {/* Network offline/online warning tagger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-brand-gray border-2 border-brand-border rounded-none">
        <div className="flex items-center gap-2">
          {isOnline ? (
            <>
              <div className="w-2.5 h-2.5 rounded-full bg-green-600"></div>
              <span className="text-xs uppercase font-bold font-mono tracking-wider">Cloud Connection Active</span>
            </>
          ) : (
            <>
              <div className="w-3 h-3 rounded-none bg-brand-orange animate-pulse"></div>
              <span className="text-xs text-brand-orange uppercase font-bold font-mono tracking-wider">Offline Mode Ready — Saved to Sandbox</span>
            </>
          )}
        </div>
        <span className="text-[10px] text-brand-text/50 font-bold font-mono uppercase tracking-widest">Inspector Timestamp: {new Date().toLocaleDateString()} UTC</span>
      </div>

      {/* Section A: Shelter Select metadata */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-brand-text uppercase tracking-widest font-sans flex items-center gap-2 border-b-2 border-brand-border pb-2">
          <Clipboard className="h-4.5 w-4.5 text-brand-orange shrink-0" />
          1. Location & Asset Identity
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Shelter Identifier Selector</label>
            <div className="flex gap-2">
              <select
                disabled={isCustomShelter}
                value={selectedShelterId}
                onChange={(e) => setSelectedShelterId(e.target.value)}
                className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-sm font-bold font-mono disabled:opacity-40 select-arrow"
              >
                {PREDEFINED_SHELTERS.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.id}] {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setIsCustomShelter(!isCustomShelter)}
                className={`px-4 py-2.5 rounded-none border-2 border-brand-border text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 ${
                  isCustomShelter 
                    ? "bg-brand-orange text-white" 
                    : "bg-brand-gray text-brand-text hover:bg-brand-border/15"
                }`}
              >
                Unlisted
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Transit Line / Route Name</label>
            <input
              type="text"
              required
              disabled={!isCustomShelter}
              placeholder="e.g. 14-Mission / 49-Van Ness"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-sm font-bold font-mono disabled:opacity-40"
            />
          </div>

          {isCustomShelter && (
            <>
              <div className="space-y-2">
                <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Custom Shelter ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MUNI-909"
                  value={shelterId}
                  onChange={(e) => setShelterId(e.target.value)}
                  className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-sm font-bold font-mono"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Custom Intersection / Shelter Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sutter St & Mason St (North)"
                  value={shelterName}
                  onChange={(e) => setShelterName(e.target.value)}
                  className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-sm font-bold"
                />
              </div>
            </>
          )}
        </div>

        {/* Browser Geolocation Coordinates */}
        <div className="p-4 bg-[#E5E5E1] rounded-none border-2 border-brand-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-bg border border-brand-border text-brand-text rounded-none shrink-0">
              <Navigation className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs uppercase font-bold tracking-wider">Inspector Geolocation Telemetry</p>
              {latitude && longitude ? (
                <p className="text-xs font-mono font-bold text-brand-orange mt-1">
                  LAT: {latitude.toFixed(6)} | LNG: {longitude.toFixed(6)}{" "}
                  {accuracy && <span className="text-brand-text/50 font-normal text-[9px]">(err: ±{accuracy}m)</span>}
                </p>
              ) : (
                <p className="text-xs italic text-brand-text/60 mt-1">Telemetry coordinate state is empty.</p>
              )}
              {gpsError && <p className="text-[10px] font-mono font-bold text-brand-orange mt-1">{gpsError}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={fetchGeolocation}
            disabled={fetchingGps}
            className="cursor-pointer bg-brand-bg hover:bg-brand-gray text-brand-text border-2 border-brand-border text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-none transition-all duration-150 active:translate-y-0.5"
          >
            {fetchingGps ? "Acquiring GNSS..." : "Re-read GPS"}
          </button>
        </div>
      </div>

      {/* Section B: Structural checklists */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-brand-text uppercase tracking-widest font-sans flex items-center gap-2 border-b-2 border-brand-border pb-2">
          <CheckSquare className="h-4.5 w-4.5 text-brand-orange shrink-0" />
          2. Physical Integrity Checklist
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Glass & Side Panels</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-1">Cracks, gaps, structural breaks</p>
            </div>
            <button
              type="button"
              onClick={() => setPanelsIntact(!panelsIntact)}
              className={`cursor-pointer px-3 py-1.5 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                panelsIntact 
                  ? "bg-brand-text text-brand-bg" 
                  : "bg-brand-orange text-white"
              }`}
            >
              {panelsIntact ? "Intact" : "Broken"}
            </button>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Foundation Structure</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-1">Anchored columns, alignment</p>
            </div>
            <button
              type="button"
              onClick={() => setStructureIntact(!structureIntact)}
              className={`cursor-pointer px-3 py-1.5 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                structureIntact 
                  ? "bg-brand-text text-brand-bg" 
                  : "bg-brand-orange text-white"
              }`}
            >
              {structureIntact ? "Intact" : "Damaged"}
            </button>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Seating & Benches</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-1">Level, secure benches</p>
            </div>
            <button
              type="button"
              onClick={() => setSeatingFunctional(!seatingFunctional)}
              className={`cursor-pointer px-3 py-1.5 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                seatingFunctional 
                  ? "bg-brand-text text-brand-bg" 
                  : "bg-brand-orange text-white"
              }`}
            >
              {seatingFunctional ? "Intact" : "Broken"}
            </button>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Solar / Photovoltaic Light</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-1">Twilight active luminaire</p>
            </div>
            <select
              value={lightingFunctional}
              onChange={(e) => setLightingFunctional(e.target.value as any)}
              className="bg-brand-bg border-2 border-brand-border text-brand-text text-[10px] font-bold uppercase tracking-wider rounded-none px-2 py-1.5 focus:outline-none focus:border-brand-orange"
            >
              <option value="yes">Functional</option>
              <option value="no">Outage</option>
              <option value="na">N/A</option>
            </select>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Waste Receptacle</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-1">No spilling, clean container</p>
            </div>
            <button
              type="button"
              onClick={() => setTrashCanPresent(!trashCanPresent)}
              className={`cursor-pointer px-3 py-1.5 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                trashCanPresent 
                  ? "bg-brand-text text-brand-bg" 
                  : "bg-brand-orange text-white"
              }`}
            >
              {trashCanPresent ? "Clear" : "Full / Mess"}
            </button>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Transit Maps Info</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-1">Up to date timetable layout</p>
            </div>
            <button
              type="button"
              onClick={() => setSchedulePresent(!schedulePresent)}
              className={`cursor-pointer px-3 py-1.5 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                schedulePresent 
                  ? "bg-brand-text text-brand-bg" 
                  : "bg-brand-orange text-white"
              }`}
            >
              {schedulePresent ? "Current" : "Missing"}
            </button>
          </div>
        </div>
      </div>

      {/* Section C: ADA Accessibility Checks */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-brand-text uppercase tracking-widest font-sans flex items-center gap-2 border-b-2 border-brand-border pb-2">
          <Accessibility className="h-4.5 w-4.5 text-brand-orange shrink-0" />
          3. ADA Title II Accessibility Check
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3.5">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">30" x 48" Wheelchair Zone</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-0.5">Floor buffer area level</p>
            </div>
            <button
              type="button"
              onClick={() => setWheelchairSpaceClear(!wheelchairSpaceClear)}
              className={`cursor-pointer w-full text-center py-2 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                wheelchairSpaceClear ? "bg-brand-text text-brand-bg" : "bg-brand-orange text-white"
              }`}
            >
              {wheelchairSpaceClear ? "Compliant" : "Blocked / Fail"}
            </button>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3.5">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Curb Transition Ramp</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-0.5">Graded ramp to sidewalk</p>
            </div>
            <button
              type="button"
              onClick={() => setSidewalkRampFunctional(!sidewalkRampFunctional)}
              className={`cursor-pointer w-full text-center py-2 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                sidewalkRampFunctional ? "bg-brand-text text-brand-bg" : "bg-brand-orange text-white"
              }`}
            >
              {sidewalkRampFunctional ? "Compliant" : "Hazard / Broken"}
            </button>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3.5">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Tactile Border Dome</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-0.5">Felt warnings on curb edge</p>
            </div>
            <select
              value={tactileWarningsPresent}
              onChange={(e) => setTactileWarningsPresent(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-[10px] font-bold uppercase tracking-wider rounded-none py-2 text-center focus:outline-none focus:border-brand-orange"
            >
              <option value="yes">Tiles OK</option>
              <option value="no">Faded / Missing</option>
              <option value="na">Not Required</option>
            </select>
          </div>

          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3.5">
            <div>
              <p className="text-xs uppercase font-bold text-brand-text">Braille Tactile Plate</p>
              <p className="text-[10px] text-brand-text/60 font-medium mt-0.5">Legible high emboss marks</p>
            </div>
            <button
              type="button"
              onClick={() => setBrailleSignagePresent(!brailleSignagePresent)}
              className={`cursor-pointer w-full text-center py-2 border-2 border-brand-border rounded-none text-[10px] font-bold uppercase tracking-wider ${
                brailleSignagePresent ? "bg-brand-text text-brand-bg" : "bg-brand-orange text-white"
              }`}
            >
              {brailleSignagePresent ? "Present" : "Absent"}
            </button>
          </div>
        </div>
      </div>

      {/* Section D: Photo attachments & Drag-drop */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-brand-text uppercase tracking-widest font-sans flex items-center gap-2 border-b-2 border-brand-border pb-2">
          <Camera className="h-4.5 w-4.5 text-brand-orange shrink-0" />
          4. Inspect Photographs (Target Proofs)
        </h3>

        {/* Custom Drag Drop framework */}
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-4 border-2 border-dashed rounded-none p-10 text-center cursor-pointer transition-all ${
            isDragging 
              ? "border-brand-orange bg-brand-orange/5" 
              : "border-brand-border bg-brand-bg hover:bg-brand-gray"
          }`}
          id="photo-uploader-drag-zone"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*"
            multiple
          />
          <Camera className="h-10 w-10 text-brand-border/40 mx-auto mb-3" />
          <p className="text-xs uppercase font-bold tracking-wider">Drag & Drop Photographs Here</p>
          <p className="text-[10px] italic text-brand-text/60 mt-1">Supports clicking or touch to capture files. Maximum limit: 10 photos.</p>
        </div>

        {/* Photog Thumbnails grids */}
        {photos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 mt-4" id="photo-thumbnails-grid">
            {photos.map((src, idx) => (
              <div key={idx} className="relative group rounded-none overflow-hidden border-2 border-brand-border aspect-square bg-[#E5E5E1]">
                <img referrerPolicy="no-referrer" src={src} alt="Upload Thumbnail" className="object-cover w-full h-full" />
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removePhoto(idx); }}
                  className="absolute bottom-1 right-1 p-2 bg-brand-bg text-brand-orange border border-brand-border transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section E: Overall Score Metrics & Comments */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-brand-text uppercase tracking-widest font-sans flex items-center gap-2 border-b-2 border-brand-border pb-2">
          <Sparkles className="h-4.5 w-4.5 text-brand-orange shrink-0" />
          5. Overall Assessment Parameters
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Maintenance Status Tier</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <option value="passed">Passed Check (No faults)</option>
              <option value="minor_issues">Minor Issues (Requires standard cleanup)</option>
              <option value="urgent_action">Urgent Actions (Safety / Blocked Area)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Accessibility Core Rating</label>
            <select
              value={accessibility}
              onChange={(e) => setAccessibility(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <option value="compliant">Fully ADA Compliant</option>
              <option value="partial">Partially Compliant (Minor adjustment)</option>
              <option value="non_compliant">Non-Compliant (Severely Blocked)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Cleanliness Rating Tier</label>
            <select
              value={cleanliness}
              onChange={(e) => setCleanliness(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none px-3 py-2.5 focus:outline-none focus:border-brand-orange text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <option value="excellent">Excellent (Spotless visual state)</option>
              <option value="fair">Fair (Normal usage, minor trash)</option>
              <option value="poor">Poor (Severe spillage, graffiti, needs wash)</option>
            </select>
          </div>
        </div>

        {/* Detailed Inspector remarks */}
        <div className="space-y-2">
          <label className="block text-xs uppercase font-bold tracking-wider text-brand-text/60">Detailed Inspector Remarks / Notes (Max 2000 chars)</label>
          <textarea
            required={status === "urgent_action"}
            maxLength={2000}
            rows={5}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder={status === "urgent_action" ? "Describe specific structural breaks or obstacles forcing urgent repair alerts immediately..." : "Notes, general observations, custom instructions..."}
            className="w-full bg-brand-bg border-2 border-brand-border text-brand-text rounded-none p-3 focus:outline-none focus:border-brand-orange text-sm font-semibold"
          />
          {status === "urgent_action" && (
            <p className="text-[10px] font-mono font-bold text-brand-orange flex items-center gap-1 mt-1">
              <Info className="h-3.5 w-3.5" /> Detailed comments description is mandatory for Priority A Urgent repair work orders.
            </p>
          )}
        </div>
      </div>

      {/* Form Action triggers */}
      <div className="pt-6 border-t-2 border-brand-border flex items-center justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer px-6 py-3.5 bg-brand-text hover:bg-brand-orange text-brand-bg hover:text-white font-bold uppercase text-xs tracking-widest border-2 border-brand-border rounded-none raw-shadow w-full sm:w-auto transition-colors flex items-center justify-center gap-2"
        >
          <Save className="h-4.5 w-4.5" />
          {submitting ? "Saving Check..." : isOnline ? "Upload Field Audit" : "Save Offline Draft"}
        </button>
      </div>
    </form>
  );
}

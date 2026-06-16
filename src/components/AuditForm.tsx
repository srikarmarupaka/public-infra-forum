import React, { useState, useEffect, useRef } from "react";
import { useInspection } from "../context/InspectionContext";
import { PREDEFINED_SHELTERS, calcDistanceInMeters, formatDistance } from "../utils/shelters";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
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

  // 2. Transit Assessment Checklist (3-4 choices to select)
  const [lightingStatus, setLightingStatus] = useState<"excellent" | "partial" | "substandard" | "none">("excellent");
  const [cctvStatus, setCctvStatus] = useState<"active" | "inactive" | "dummy" | "none">("none");
  const [pedestrianCrossing, setPedestrianCrossing] = useState<"grade_separated" | "marked" | "none" | "hazard">("none");
  const [wheelchairAccess, setWheelchairAccess] = useState<"fully_compliant" | "partially_compliant" | "non_compliant" | "inaccessible">("fully_compliant");
  const [footpathStatus, setFootpathStatus] = useState<"excellent" | "fair" | "substandard" | "none">("excellent");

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

  // 7. Google Maps Places & Fallback Lists
  const placesLib = useMapsLibrary("places");
  const [nearbyStops, setNearbyStops] = useState<any[]>([]);
  const [loadingStops, setLoadingStops] = useState(false);
  const [usingGmaps, setUsingGmaps] = useState(false);

  const computeLocalPredefinedDistances = (lat: number | null, lng: number | null) => {
    setUsingGmaps(false);
    if (lat !== null && lng !== null) {
      const list = PREDEFINED_SHELTERS.map((s) => {
        const dist = calcDistanceInMeters(lat, lng, s.defaultLocation.lat, s.defaultLocation.lng);
        return {
          ...s,
          distance: dist
        };
      });
      // Sort by distance ascending
      list.sort((a, b) => (a.distance || 0) - (b.distance || 0));
      setNearbyStops(list.slice(0, 5));
    } else {
      setNearbyStops(PREDEFINED_SHELTERS.slice(0, 5));
    }
  };

  useEffect(() => {
    if (latitude === null || longitude === null) {
      setNearbyStops(PREDEFINED_SHELTERS.slice(0, 5));
      setUsingGmaps(false);
      return;
    }

    if (placesLib) {
      setLoadingStops(true);
      try {
        const dummy = document.createElement("div");
        const service = new (window as any).google.maps.places.PlacesService(dummy);
        
        service.nearbySearch(
          {
            location: { lat: latitude, lng: longitude },
            radius: 2000, // 2km radius query
            type: "transit_station"
          },
          (results: any[], status: string) => {
            setLoadingStops(false);
            if (status === (window as any).google.maps.places.PlacesServiceStatus.OK && results) {
              const items = results
                .slice(0, 5)
                .map((place, idx) => {
                  const pLat = place.geometry?.location?.lat() || latitude;
                  const pLng = place.geometry?.location?.lng() || longitude;
                  const distance = calcDistanceInMeters(latitude, longitude, pLat, pLng);
                  
                  return {
                    id: `BS-GMP-${place.place_id?.substring(0, 6).toUpperCase() || idx}`,
                    name: place.name || "Transit Stop",
                    route: "MUNI Transit Line",
                    defaultLocation: { lat: pLat, lng: pLng },
                    distance: distance
                  };
                });
              items.sort((a, b) => (a.distance || 0) - (b.distance || 0));
              setNearbyStops(items);
              setUsingGmaps(true);
            } else {
              console.warn("Places status not OK:", status);
              computeLocalPredefinedDistances(latitude, longitude);
            }
          }
        );
      } catch (err) {
        console.error("Places execution error:", err);
        setLoadingStops(false);
        computeLocalPredefinedDistances(latitude, longitude);
      }
    } else {
      computeLocalPredefinedDistances(latitude, longitude);
    }
  }, [placesLib, latitude, longitude]);

  const handleSelectNearbyStop = (stop: any) => {
    setIsCustomShelter(true);
    setShelterId(stop.id);
    setShelterName(stop.name);
    setRoute(stop.route);
    setLatitude(stop.defaultLocation.lat);
    setLongitude(stop.defaultLocation.lng);
    setAccuracy(10);
  };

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

  // Initial Geolocation fetch on mount
  useEffect(() => {
    fetchGeolocation();
  }, []);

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
        lightingStatus,
        cctvStatus,
        pedestrianCrossing,
        wheelchairAccess,
        footpathStatus,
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
                onClick={() => {
                  const val = !isCustomShelter;
                  setIsCustomShelter(val);
                  if (val) {
                    setShelterId("");
                    setShelterName("");
                    setRoute("");
                    setLatitude(null);
                    setLongitude(null);
                    setAccuracy(null);
                    setGpsError(null);
                  } else {
                    // Reset to predefined
                    setSelectedShelterId(PREDEFINED_SHELTERS[0].id);
                  }
                }}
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

          {/* GPS-targeted nearest 5 bus stops visual section */}
          <div className="md:col-span-2 p-5 bg-brand-bg border-2 border-brand-border rounded-none raw-shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-brand-border pb-2.5">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 bg-brand-orange rounded-none"></span>
                <h4 className="text-xs uppercase font-black tracking-widest text-brand-text font-mono">
                  GPS-Targeted Nearest 5 Bus Stops {usingGmaps ? "(Live Google Maps)" : "(Precomputed Fallbacks)"}
                </h4>
              </div>
              <span className="text-[10px] font-mono font-bold text-brand-orange bg-brand-gray px-1.5 py-0.5 border border-brand-border">
                {latitude !== null && longitude !== null ? "Position Lock Ready" : "Awaiting GNSS/GPS"}
              </span>
            </div>

            {nearbyStops.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-brand-border/40 bg-[#E5E5E1]/20">
                <p className="text-xs italic text-brand-text/50 font-mono">
                  Current coordinates undefined. Use "Re-read GPS" below to lock position and scan.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {nearbyStops.map((stop) => {
                  const isSelected = shelterId === stop.id;
                  return (
                    <div
                      key={stop.id}
                      className={`p-4 border-2 flex flex-col justify-between gap-4 transition-all duration-150 rounded-none text-left ${
                        isSelected
                          ? "border-brand-orange bg-brand-orange/5 raw-shadow"
                          : "border-brand-border bg-brand-gray/20 hover:bg-[#E5E5E1]"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-extrabold font-mono text-[9px] uppercase bg-brand-border text-brand-bg px-1 py-0.5">
                            {stop.id}
                          </span>
                          {stop.distance !== undefined && (
                            <span className="text-[10px] font-mono font-bold text-brand-orange">
                              {formatDistance(stop.distance)}
                            </span>
                          )}
                        </div>
                        <h5 className="text-xs font-black line-clamp-2 text-brand-text leading-tight uppercase font-mono">
                          {stop.name}
                        </h5>
                        <p className="text-[9px] font-mono text-brand-text/50 italic truncate">
                          {stop.route}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectNearbyStop(stop)}
                        className={`cursor-pointer w-full text-center py-1.5 text-[9px] font-mono font-black uppercase border-2 transition-all duration-100 ${
                          isSelected
                            ? "bg-brand-orange text-white border-brand-orange"
                            : "bg-brand-bg border-brand-border text-brand-text hover:bg-[#1A1A1A] hover:text-white"
                        }`}
                      >
                        {isSelected ? "Active" : "Auto-Fill"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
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

      {/* Section B: Transit Infrastructure Audit Criteria */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-brand-text uppercase tracking-widest font-sans flex items-center gap-2 border-b-2 border-brand-border pb-2">
          <CheckSquare className="h-4.5 w-4.5 text-brand-orange shrink-0" />
          2. Transit Infrastructure Audit Criteria
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Lighting? */}
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs uppercase font-black text-brand-text">A. Lighting Infrastructure</p>
              <p className="text-[10px] text-brand-text/60 mt-1">Shelter illumination and solar luminaire status</p>
            </div>
            <select
              value={lightingStatus}
              onChange={(e) => setLightingStatus(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-xs font-bold uppercase tracking-wider rounded-none p-2.5 focus:outline-none focus:border-brand-orange cursor-pointer font-mono"
            >
              <option value="excellent">Excellent (Solar Active / Bright)</option>
              <option value="partial">Partial (Dim / Low Visibility)</option>
              <option value="substandard">Substandard (Outage / Flickering)</option>
              <option value="none">None (No Lighting Present)</option>
            </select>
          </div>

          {/* CCTV? */}
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs uppercase font-black text-brand-text">B. CCTV Security Camera</p>
              <p className="text-[10px] text-brand-text/60 mt-1">Visual safety monitoring system presence</p>
            </div>
            <select
              value={cctvStatus}
              onChange={(e) => setCctvStatus(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-xs font-bold uppercase tracking-wider rounded-none p-2.5 focus:outline-none focus:border-brand-orange cursor-pointer font-mono"
            >
              <option value="none">None (No Camera Installed)</option>
              <option value="active">Active (Recording / Status Lamp ON)</option>
              <option value="inactive">Inactive (Powered Down / Faulty)</option>
              <option value="dummy">Dummy (Visible Decoy Housing)</option>
            </select>
          </div>

          {/* Pedestrian Crossing? */}
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs uppercase font-black text-brand-text">C. Pedestrian Crossing Safety</p>
              <p className="text-[10px] text-brand-text/60 mt-1">Safe street-crossing provision nearby</p>
            </div>
            <select
              value={pedestrianCrossing}
              onChange={(e) => setPedestrianCrossing(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-xs font-bold uppercase tracking-wider rounded-none p-2.5 focus:outline-none focus:border-brand-orange cursor-pointer font-mono"
            >
              <option value="none">None (No Crossing Marked)</option>
              <option value="grade_separated">Grade-Separated / Signalized</option>
              <option value="marked">Marked Zebra Crossing Only</option>
              <option value="hazard">Hazardous (High-Speed / Blind Curve)</option>
            </select>
          </div>

          {/* Wheelchair Accessibility? */}
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs uppercase font-black text-brand-text">D. Wheelchair Accessibility (ADA)</p>
              <p className="text-[10px] text-brand-text/60 mt-1">Compliant boarding zone & ramp metrics</p>
            </div>
            <select
              value={wheelchairAccess}
              onChange={(e) => setWheelchairAccess(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-xs font-bold uppercase tracking-wider rounded-none p-2.5 focus:outline-none focus:border-brand-orange cursor-pointer font-mono"
            >
              <option value="fully_compliant">Fully Compliant (Level Pad & Ramp)</option>
              <option value="partially_compliant">Partially Compliant (Minor Obstacle)</option>
              <option value="non_compliant">Non-Compliant (Severe Gaps / Steep)</option>
              <option value="inaccessible">Inaccessible (Blocked Curb / Step)</option>
            </select>
          </div>

          {/* Footpath? */}
          <div className="p-4 bg-brand-bg border-2 border-brand-border rounded-none flex flex-col justify-between gap-3 md:col-span-2">
            <div>
              <p className="text-xs uppercase font-black text-brand-text">E. Footpath Connection</p>
              <p className="text-[10px] text-brand-text/60 mt-1">Standard walking access paths to and from the transit halt</p>
            </div>
            <select
              value={footpathStatus}
              onChange={(e) => setFootpathStatus(e.target.value as any)}
              className="w-full bg-brand-bg border-2 border-brand-border text-brand-text text-xs font-bold uppercase tracking-wider rounded-none p-2.5 focus:outline-none focus:border-brand-orange cursor-pointer font-mono"
            >
              <option value="excellent">Excellent (Wide / Fully Paved / Safe)</option>
              <option value="fair">Fair (Narrow / Minor Cracks / Passable)</option>
              <option value="substandard">Substandard (Damaged / Major Obstacles)</option>
              <option value="none">None (Dirt Shoulders / Grass / Mud)</option>
            </select>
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

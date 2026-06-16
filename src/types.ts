export interface LatLng {
  lat: number;
  lng: number;
  accuracy?: number;
}

export type ShelterStatus = "passed" | "minor_issues" | "urgent_action";
export type AccessibilityStatus = "compliant" | "partial" | "non_compliant";
export type CleanlinessStatus = "excellent" | "fair" | "poor";

export interface BusShelterAudit {
  id: string;
  shelterId: string;
  shelterName: string;
  route: string;
  
  // Transit Assessment Categories (3-4 choices to select)
  lightingStatus: "excellent" | "partial" | "substandard" | "none";
  cctvStatus: "active" | "inactive" | "dummy" | "none";
  pedestrianCrossing: "grade_separated" | "marked" | "none" | "hazard";
  wheelchairAccess: "fully_compliant" | "partially_compliant" | "non_compliant" | "inaccessible";
  footpathStatus: "excellent" | "fair" | "substandard" | "none";
  
  // Main Assessment Scores
  status: ShelterStatus;
  accessibility: AccessibilityStatus;
  cleanliness: CleanlinessStatus;
  
  // Media & Metadata
  photos: string[]; // base64 strings
  location: LatLng | null;
  comments: string;
  inspectorId: string;
  inspectorEmail: string;
  createdAt: string; // ISO String for offline tracking, serverTimestamp will be set
  updatedAt: string;
}

export interface UrgentAlert {
  id: string;
  shelterId: string;
  shelterName: string;
  route: string;
  issue: string;
  severity: "urgent";
  status: "open" | "resolved";
  inspectorId: string;
  inspectorEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfflineSyncQueueItem {
  id: string;
  type: "CREATE_AUDIT" | "CREATE_ALERT";
  data: BusShelterAudit | UrgentAlert;
  timestamp: number;
}

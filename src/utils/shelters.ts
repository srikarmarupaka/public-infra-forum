export interface ShelterDefinition {
  id: string;
  name: string;
  route: string;
  defaultLocation: { lat: number; lng: number };
  distance?: number; // Distance in meters
}

export const PREDEFINED_SHELTERS: ShelterDefinition[] = [
  { id: "BS-014", name: "Market St & 4th St (Eastbound)", route: "F-Market / 9-San Bruno", defaultLocation: { lat: 37.7858, lng: -122.4041 } },
  { id: "BS-089", name: "Mission St & 24th St (Southbound)", route: "14-Mission / 49-Van Ness", defaultLocation: { lat: 37.7522, lng: -122.4184 } },
  { id: "BS-122", name: "Geary Blvd & Park Presidio (Westbound)", route: "38-Geary / 38R-Geary Rapid", defaultLocation: { lat: 37.7801, lng: -122.4718 } },
  { id: "BS-204", name: "Van Ness Ave & McAllister St (Northbound)", route: "49-Van Ness / 5-Fulton", defaultLocation: { lat: 37.7798, lng: -122.4207 } },
  { id: "BS-341", name: "3rd St & Palou Ave (Southbound)", route: "T-Third Street / 15-Bayview", defaultLocation: { lat: 37.7341, lng: -122.3904 } },
  { id: "BS-411", name: "Castro St & 18th St (Northbound)", route: "33-Ashbury / 35-Eureka", defaultLocation: { lat: 37.7608, lng: -122.4349 } }
];

export function calcDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Radius of Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(2)}km`;
}


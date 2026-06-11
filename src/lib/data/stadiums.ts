import type { Stadium } from "../types";

// 16 host venues across the US, Mexico and Canada (from the README).
export const STADIUMS: Stadium[] = [
  { id: "1", name: "Estadio Azteca", city: "Mexico City", country: "Mexico", capacity: 83000 },
  { id: "2", name: "MetLife Stadium", city: "New York / New Jersey", country: "United States", capacity: 82500 },
  { id: "3", name: "AT&T Stadium", city: "Dallas", country: "United States", capacity: 94000 },
  { id: "4", name: "SoFi Stadium", city: "Los Angeles", country: "United States", capacity: 70000 },
  { id: "5", name: "Hard Rock Stadium", city: "Miami", country: "United States", capacity: 65000 },
  { id: "6", name: "Mercedes-Benz Stadium", city: "Atlanta", country: "United States", capacity: 75000 },
  { id: "7", name: "NRG Stadium", city: "Houston", country: "United States", capacity: 72000 },
  { id: "8", name: "Lincoln Financial Field", city: "Philadelphia", country: "United States", capacity: 69000 },
  { id: "9", name: "Levi's Stadium", city: "San Francisco", country: "United States", capacity: 71000 },
  { id: "10", name: "Lumen Field", city: "Seattle", country: "United States", capacity: 69000 },
  { id: "11", name: "Gillette Stadium", city: "Boston", country: "United States", capacity: 65000 },
  { id: "12", name: "Arrowhead Stadium", city: "Kansas City", country: "United States", capacity: 73000 },
  { id: "13", name: "Estadio Akron", city: "Guadalajara", country: "Mexico", capacity: 48000 },
  { id: "14", name: "Estadio BBVA", city: "Monterrey", country: "Mexico", capacity: 53500 },
  { id: "15", name: "BC Place", city: "Vancouver", country: "Canada", capacity: 54000 },
  { id: "16", name: "BMO Field", city: "Toronto", country: "Canada", capacity: 45000 },
];

export const STADIUM_BY_ID: Record<string, Stadium> = Object.fromEntries(
  STADIUMS.map((s) => [s.id, s]),
);

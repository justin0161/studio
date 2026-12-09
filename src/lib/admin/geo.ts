// Approximate centre points (latitude, longitude) of countries, for placing visitors on the admin globe.
// Countries not listed are still counted, just not drawn.
export const COUNTRY: Record<string, { name: string; lat: number; lng: number }> = {
  GB: { name: "United Kingdom", lat: 54, lng: -2 }, IE: { name: "Ireland", lat: 53.2, lng: -8 }, US: { name: "United States", lat: 39.8, lng: -98.6 },
  CA: { name: "Canada", lat: 56, lng: -106 }, MX: { name: "Mexico", lat: 23.6, lng: -102.5 }, BR: { name: "Brazil", lat: -10.8, lng: -52.9 },
  AR: { name: "Argentina", lat: -34, lng: -64 }, CL: { name: "Chile", lat: -35.7, lng: -71.5 }, CO: { name: "Colombia", lat: 4.6, lng: -74.1 },
  PE: { name: "Peru", lat: -9.2, lng: -75 }, VE: { name: "Venezuela", lat: 7, lng: -66 }, FR: { name: "France", lat: 46.6, lng: 2.2 },
  DE: { name: "Germany", lat: 51.2, lng: 10.4 }, ES: { name: "Spain", lat: 40.2, lng: -3.7 }, PT: { name: "Portugal", lat: 39.6, lng: -8 },
  IT: { name: "Italy", lat: 42.8, lng: 12.6 }, NL: { name: "Netherlands", lat: 52.2, lng: 5.3 }, BE: { name: "Belgium", lat: 50.6, lng: 4.6 },
  LU: { name: "Luxembourg", lat: 49.8, lng: 6.1 }, CH: { name: "Switzerland", lat: 46.8, lng: 8.2 }, AT: { name: "Austria", lat: 47.6, lng: 14.1 },
  DK: { name: "Denmark", lat: 56, lng: 10 }, NO: { name: "Norway", lat: 61, lng: 9 }, SE: { name: "Sweden", lat: 62, lng: 15 },
  FI: { name: "Finland", lat: 64, lng: 26 }, IS: { name: "Iceland", lat: 65, lng: -18.5 }, PL: { name: "Poland", lat: 52, lng: 19.4 },
  CZ: { name: "Czechia", lat: 49.8, lng: 15.5 }, SK: { name: "Slovakia", lat: 48.7, lng: 19.7 }, HU: { name: "Hungary", lat: 47.2, lng: 19.5 },
  RO: { name: "Romania", lat: 45.9, lng: 25 }, BG: { name: "Bulgaria", lat: 42.7, lng: 25.5 }, GR: { name: "Greece", lat: 39.1, lng: 22 },
  HR: { name: "Croatia", lat: 45.1, lng: 15.2 }, SI: { name: "Slovenia", lat: 46.1, lng: 14.8 }, RS: { name: "Serbia", lat: 44, lng: 21 },
  UA: { name: "Ukraine", lat: 49, lng: 31.2 }, LT: { name: "Lithuania", lat: 55.2, lng: 23.9 }, LV: { name: "Latvia", lat: 56.9, lng: 24.6 },
  EE: { name: "Estonia", lat: 58.6, lng: 25 }, MT: { name: "Malta", lat: 35.9, lng: 14.4 }, CY: { name: "Cyprus", lat: 35, lng: 33 },
  TR: { name: "Türkiye", lat: 39, lng: 35.2 }, RU: { name: "Russia", lat: 61.5, lng: 99 }, IL: { name: "Israel", lat: 31.5, lng: 34.9 },
  AE: { name: "United Arab Emirates", lat: 24, lng: 54 }, SA: { name: "Saudi Arabia", lat: 24, lng: 45 }, QA: { name: "Qatar", lat: 25.3, lng: 51.2 },
  EG: { name: "Egypt", lat: 26.8, lng: 30.8 }, MA: { name: "Morocco", lat: 31.8, lng: -7.1 }, NG: { name: "Nigeria", lat: 9.1, lng: 8.7 },
  GH: { name: "Ghana", lat: 7.9, lng: -1 }, KE: { name: "Kenya", lat: 0, lng: 37.9 }, ZA: { name: "South Africa", lat: -30.6, lng: 22.9 },
  IN: { name: "India", lat: 21, lng: 78 }, PK: { name: "Pakistan", lat: 30.4, lng: 69.3 }, BD: { name: "Bangladesh", lat: 23.7, lng: 90.4 },
  LK: { name: "Sri Lanka", lat: 7.9, lng: 80.8 }, CN: { name: "China", lat: 35.9, lng: 104.2 }, HK: { name: "Hong Kong", lat: 22.3, lng: 114.2 },
  TW: { name: "Taiwan", lat: 23.7, lng: 121 }, JP: { name: "Japan", lat: 36.2, lng: 138.3 }, KR: { name: "South Korea", lat: 36.5, lng: 127.9 },
  SG: { name: "Singapore", lat: 1.35, lng: 103.8 }, MY: { name: "Malaysia", lat: 4.2, lng: 102 }, TH: { name: "Thailand", lat: 15.9, lng: 101 },
  VN: { name: "Vietnam", lat: 14.1, lng: 108.3 }, PH: { name: "Philippines", lat: 12.9, lng: 121.8 }, ID: { name: "Indonesia", lat: -2.5, lng: 118 },
  AU: { name: "Australia", lat: -25.3, lng: 133.8 }, NZ: { name: "New Zealand", lat: -41, lng: 174 },
};

/** A point on a sphere of radius r for a latitude/longitude in degrees. */
export function latLngToXYZ(lat: number, lng: number, r: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)];
}

export function flag(code: string) {
  return /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "";
}

export const MUNICIPALITIES = [
  { id: 'alfonso', name: 'Alfonso', short: 'Alfonso', kind: 'Municipality', pop: 59306, area: 66.58, barangays: 32, lat: 14.1383, lng: 120.8561, side: 'l' },
  { id: 'amadeo', name: 'Amadeo', short: 'Amadeo', kind: 'Municipality', pop: 41901, area: 36.92, barangays: 26, lat: 14.1695, lng: 120.9219, side: 'r' },
  { id: 'bacoor', name: 'Bacoor', short: 'Bacoor', kind: 'City', pop: 664625, area: 46.17, barangays: 47, lat: 14.4594, lng: 120.9401, side: 'r' },
  { id: 'carmona', name: 'Carmona', short: 'Carmona', kind: 'City', pop: 106256, area: 29.68, barangays: 14, lat: 14.3158, lng: 121.0561, side: 'l' },
  { id: 'cavite-city', name: 'Cavite City', short: 'Cavite City', kind: 'City', pop: 100674, area: 10.89, barangays: 84, lat: 14.482, lng: 120.9089, side: 'r' },
  { id: 'dasmarinas', name: 'Dasmariñas', short: 'Dasmariñas', kind: 'City', pop: 703141, area: 90.13, barangays: 75, lat: 14.327, lng: 120.937, side: 'r' },
  { id: 'general-emilio-aguinaldo', name: 'General Emilio Aguinaldo', short: 'Gen. E. Aguinaldo', kind: 'Municipality', pop: 23973, area: 42.13, barangays: 14, lat: 14.1845, lng: 120.797, side: 'b' },
  { id: 'general-mariano-alvarez', name: 'General Mariano Alvarez', short: 'Gen. M. Alvarez', kind: 'Municipality', pop: 172433, area: 9.4, barangays: 27, lat: 14.2983, lng: 121.0069, side: 'l' },
  { id: 'general-trias', name: 'General Trias', short: 'Gen. Trias', kind: 'City', pop: 450583, area: 90.01, barangays: 33, lat: 14.3862, lng: 120.8805, side: 'r' },
  { id: 'imus', name: 'Imus', short: 'Imus', kind: 'City', pop: 496794, area: 53.15, barangays: 97, lat: 14.4189, lng: 120.9312, side: 'r' },
  { id: 'indang', name: 'Indang', short: 'Indang', kind: 'Municipality', pop: 68699, area: 74.9, barangays: 36, lat: 14.1954, lng: 120.8773, side: 'l' },
  { id: 'kawit', name: 'Kawit', short: 'Kawit', kind: 'Municipality', pop: 107535, area: 25.15, barangays: 23, lat: 14.4441, lng: 120.9035, side: 't' },
  { id: 'magallanes', name: 'Magallanes', short: 'Magallanes', kind: 'Municipality', pop: 23851, area: 73.07, barangays: 16, lat: 14.1876, lng: 120.7569, side: 'l' },
  { id: 'maragondon', name: 'Maragondon', short: 'Maragondon', kind: 'Municipality', pop: 40687, area: 164.61, barangays: 27, lat: 14.2737, lng: 120.7362, side: 'b' },
  { id: 'mendez', name: 'Mendez', short: 'Mendez', kind: 'Municipality', pop: 34879, area: 43.27, barangays: 24, lat: 14.13, lng: 120.9051, side: 'b' },
  { id: 'naic', name: 'Naic', short: 'Naic', kind: 'Municipality', pop: 160987, area: 75.81, barangays: 30, lat: 14.3214, lng: 120.7717, side: 'l' },
  { id: 'noveleta', name: 'Noveleta', short: 'Noveleta', kind: 'Municipality', pop: 49452, area: 16.43, barangays: 16, lat: 14.4333, lng: 120.8833, side: 'l' },
  { id: 'rosario', name: 'Rosario', short: 'Rosario', kind: 'Municipality', pop: 110807, area: 7.61, barangays: 20, lat: 14.4151, lng: 120.8533, side: 'l' },
  { id: 'silang', name: 'Silang', short: 'Silang', kind: 'Municipality', pop: 295644, area: 209.43, barangays: 64, lat: 14.2236, lng: 120.9741, side: 'r' },
  { id: 'tagaytay', name: 'Tagaytay', short: 'Tagaytay', kind: 'City', pop: 85330, area: 65.0, barangays: 34, lat: 14.1149, lng: 120.9635, side: 'r' },
  { id: 'tanza', name: 'Tanza', short: 'Tanza', kind: 'Municipality', pop: 312116, area: 78.33, barangays: 41, lat: 14.3924, lng: 120.8535, side: 'l' },
  { id: 'ternate', name: 'Ternate', short: 'Ternate', kind: 'Municipality', pop: 24653, area: 59.93, barangays: 10, lat: 14.2859, lng: 120.7164, side: 'l' },
  { id: 'trece-martires', name: 'Trece Martires', short: 'Trece Martires', kind: 'City', pop: 210503, area: 39.1, barangays: 13, lat: 14.2794, lng: 120.8672, side: 'l' },
]

export const Municipalities = MUNICIPALITIES

const BY_ID = Object.fromEntries(MUNICIPALITIES.map((m) => [m.id, m]))
export const getMuni = (id) => BY_ID[id]
export const muniName = (id) => BY_ID[id]?.name ?? 'Unknown'

export const PROVINCE = {
  population: MUNICIPALITIES.reduce((t, m) => t + m.pop, 0),
  barangays: MUNICIPALITIES.reduce((t, m) => t + m.barangays, 0),
  count: MUNICIPALITIES.length,
}
//DEC 3//
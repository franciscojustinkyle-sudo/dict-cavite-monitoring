import { addDays } from '../lib/format.js'
 
const M = 1_000_000
 
export const makeSeedProjects = () => [
  { id: 'P-001', name: 'Free Wi-Fi for All: Imus public plaza', category: 'Free Wi-Fi', municipalityId: 'imus', status: 'Ongoing', progress: 72, budget: 3.2 * M, spent: 2.1 * M, start: addDays(-140), end: addDays(35), lead: 'R. Santos', notes: 'Access points installed at 6 of 8 sites.' },
  { id: 'P-002', name: 'Free Wi-Fi: Tagaytay public market', category: 'Free Wi-Fi', municipalityId: 'tagaytay', status: 'Completed', progress: 100, budget: 2.8 * M, spent: 2.65 * M, start: addDays(-300), end: addDays(-45), lead: 'L. Villanueva', notes: 'Turned over to the city government.' },
  { id: 'P-003', name: 'Broadband backbone extension: Silang', category: 'Connectivity', municipalityId: 'silang', status: 'Delayed', progress: 45, budget: 18.5 * M, spent: 9.8 * M, start: addDays(-260), end: addDays(-12), lead: 'J. Reyes', notes: 'Right-of-way permits pending for two barangays.' },
  { id: 'P-004', name: 'Tech4ED digital center: General Trias', category: 'Digital Skills', municipalityId: 'general-trias', status: 'Ongoing', progress: 55, budget: 5.4 * M, spent: 3.1 * M, start: addDays(-120), end: addDays(60), lead: 'A. Dela Cruz', notes: 'Training room fit-out under way.' },
  { id: 'P-005', name: 'Provincial eGov services portal', category: 'eGovernance', municipalityId: 'trece-martires', status: 'Ongoing', progress: 80, budget: 9.0 * M, spent: 8.9 * M, start: addDays(-200), end: addDays(25), lead: 'M. Santos', notes: 'Payment gateway integration still open.' },
  { id: 'P-006', name: 'Cybersecurity awareness roadshow', category: 'Cybersecurity', municipalityId: 'dasmarinas', status: 'Planning', progress: 5, budget: 1.2 * M, spent: 0.05 * M, start: addDays(10), end: addDays(120), lead: 'C. Mendoza', notes: 'Venues and schedule being confirmed.' },
  { id: 'P-007', name: 'Command center ICT upgrade: Bacoor', category: 'Infrastructure', municipalityId: 'bacoor', status: 'Ongoing', progress: 38, budget: 12.0 * M, spent: 13.1 * M, start: addDays(-180), end: addDays(90), lead: 'J. Reyes', notes: 'Variation order needed for video wall.' },
  { id: 'P-008', name: 'Cell tower site survey: Maragondon', category: 'Connectivity', municipalityId: 'maragondon', status: 'On hold', progress: 20, budget: 2.5 * M, spent: 0.6 * M, start: addDays(-90), end: addDays(70), lead: 'L. Villanueva', notes: 'Waiting for landowner consent.' },
  { id: 'P-009', name: 'Digital literacy training: Naic', category: 'Digital Skills', municipalityId: 'naic', status: 'Completed', progress: 100, budget: 1.5 * M, spent: 1.4 * M, start: addDays(-200), end: addDays(-60), lead: 'A. Dela Cruz', notes: '420 participants trained.' },
  { id: 'P-010', name: 'Municipal fiber link: Kawit', category: 'Connectivity', municipalityId: 'kawit', status: 'Ongoing', progress: 90, budget: 7.6 * M, spent: 6.9 * M, start: addDays(-170), end: addDays(12), lead: 'M. Santos', notes: 'Final splicing and testing.' },
  { id: 'P-011', name: 'Free Wi-Fi: Carmona barangay halls', category: 'Free Wi-Fi', municipalityId: 'carmona', status: 'Ongoing', progress: 60, budget: 2.2 * M, spent: 1.1 * M, start: addDays(-80), end: addDays(50), lead: 'R. Santos', notes: '' },
  { id: 'P-012', name: 'Disaster information dashboard: Cavite City', category: 'eGovernance', municipalityId: 'cavite-city', status: 'Planning', progress: 10, budget: 3.5 * M, spent: 0.2 * M, start: addDays(-15), end: addDays(150), lead: 'C. Mendoza', notes: 'Requirements gathering with the local DRRM office.' },
  { id: 'P-013', name: 'Network security audit: Alfonso', category: 'Cybersecurity', municipalityId: 'alfonso', status: 'Completed', progress: 100, budget: 0.9 * M, spent: 0.85 * M, start: addDays(-120), end: addDays(-30), lead: 'L. Villanueva', notes: 'Findings report submitted.' },
  { id: 'P-014', name: 'Public Wi-Fi: Tanza town center', category: 'Free Wi-Fi', municipalityId: 'tanza', status: 'Delayed', progress: 30, budget: 3.0 * M, spent: 1.3 * M, start: addDays(-200), end: addDays(-20), lead: 'R. Santos', notes: 'Equipment delivery delayed by supplier.' },
]
 
export const makeSeedUsers = () => [
  {
    id: 'u-1',
    username: 'maria.santos',
    password: 'password123',
    name: 'Maria Santos',
    email: 'maria.santos@example.gov.ph',
    role: 'admin',
    office: 'Provincial office',
    active: true,
  },
  {
    id: 'u-2',
    username: 'jose.reyes',
    password: 'password123',
    name: 'Jose Reyes',
    email: 'jose.reyes@example.gov.ph',
    role: 'officer',
    office: 'Projects unit',
    active: true,
  },
  {
    id: 'u-3',
    username: 'ana.delacruz',
    password: 'password123',
    name: 'Ana Dela Cruz',
    email: 'ana.delacruz@example.gov.ph',
    role: 'user',
    office: 'Field team, Imus',
    active: true,
  },
  {
    id: 'u-4',
    username: 'carlo.mendoza',
    password: 'password123',
    name: 'Carlo Mendoza',
    email: 'carlo.mendoza@example.gov.ph',
    role: 'user',
    office: 'Field team, Dasmariñas',
    active: true,
  },
  {
    id: 'u-5',
    username: 'liza.navarro',
    password: 'password123',
    name: 'Liza Navarro',
    email: 'liza.navarro@example.gov.ph',
    role: 'viewer',
    office: 'Planning division',
    active: true,
  },
]
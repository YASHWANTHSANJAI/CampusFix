// Edit this file to adapt CampusFix to your campus.
export const CAMPUS = {
  name: import.meta.env.VITE_CAMPUS_NAME || 'Kalasalingam Academy',
  blocks: [
    'Boys Hostel A',
    'Boys Hostel B',
    'Boys Hostel C',
    'Girls Hostel 1',
    'Girls Hostel 2',
    'Mess & Canteen',
    'Academic Block',
  ],
  overdueDays: 7, // pending longer than this is flagged red / "overdue"
};

export const CATEGORIES = [
  { id: 'electrical', label: 'Electrical', hint: 'Fan, light, socket' },
  { id: 'plumbing', label: 'Water & Plumbing', hint: 'Leak, tap, drain' },
  { id: 'network', label: 'Wi-Fi & Network', hint: 'Router, LAN, speed' },
  { id: 'furniture', label: 'Furniture', hint: 'Cot, table, door' },
  { id: 'cleaning', label: 'Cleaning', hint: 'Washroom, corridor' },
  { id: 'mess', label: 'Mess & Food', hint: 'Quality, hygiene' },
  { id: 'security', label: 'Safety & Security', hint: 'Lock, CCTV, light' },
  { id: 'other', label: 'Other', hint: 'Anything else' },
];

export const STATUSES = [
  { id: 'open', label: 'Open', color: 'var(--c-open)' },
  { id: 'in_progress', label: 'In progress', color: 'var(--c-prog)' },
  { id: 'resolved', label: 'Resolved', color: 'var(--c-done)' },
  { id: 'rejected', label: 'Rejected', color: 'var(--c-rej)' },
];

export const PRIORITIES = [
  { id: 'low', label: 'Low', rank: 0 },
  { id: 'normal', label: 'Normal', rank: 1 },
  { id: 'high', label: 'High', rank: 2 },
  { id: 'urgent', label: 'Urgent', rank: 3 },
];

export const ROLES = [
  { id: 'student', label: 'Student' },
  { id: 'staff', label: 'Maintenance staff' },
  { id: 'warden', label: 'Warden' },
];

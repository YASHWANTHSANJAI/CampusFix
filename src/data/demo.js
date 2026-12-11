// Offline demo backend: everything lives in localStorage so the app runs with zero setup.
import { DAY, HOUR } from '../lib/util';
import { CAMPUS } from '../config';

const DB_KEY = 'campusfix.demo.db.v1';
const SESSION_KEY = 'campusfix.demo.session';
const listeners = new Set();

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const USERS = [
  { id: 'u_aarav', name: 'Aarav Kumar', email: 'aarav@demo.edu', role: 'student', block: CAMPUS.blocks[0], room: '214' },
  { id: 'u_meera', name: 'Meera Iyer', email: 'meera@demo.edu', role: 'student', block: CAMPUS.blocks[3], room: '108' },
  { id: 'u_rohan', name: 'Rohan Das', email: 'rohan@demo.edu', role: 'student', block: CAMPUS.blocks[1], room: '305' },
  { id: 'u_divya', name: 'Divya Nair', email: 'divya@demo.edu', role: 'student', block: CAMPUS.blocks[4], room: '221' },
  { id: 'u_vikram', name: 'Vikram Raj', email: 'vikram@demo.edu', role: 'student', block: CAMPUS.blocks[2], room: '117' },
  { id: 'u_sana', name: 'Sana Fathima', email: 'sana@demo.edu', role: 'student', block: CAMPUS.blocks[3], room: '312' },
  { id: 's_ravi', name: 'Ravi (Electrician)', email: 'ravi@demo.edu', role: 'staff', block: '', room: '' },
  { id: 's_selvam', name: 'Selvam (Plumber)', email: 'selvam@demo.edu', role: 'staff', block: '', room: '' },
  { id: 's_anand', name: 'Anand (Network)', email: 'anand@demo.edu', role: 'staff', block: '', room: '' },
  { id: 'w_lakshmi', name: 'Mrs. Lakshmi (Warden)', email: 'warden@demo.edu', role: 'warden', block: '', room: '' },
].map((u) => ({ ...u, createdAt: Date.now() - 60 * DAY, photo: '' }));

const POOL = {
  electrical: ['Ceiling fan not working', 'Tube light flickering', 'Socket near bed sparks', 'Corridor light is out', 'Fan regulator broken'],
  plumbing: ['Water leaking from bathroom tap', 'No hot water in geyser', 'Drain blocked in washroom', 'Overhead tank overflowing', 'Flush not working'],
  network: ['Wi-Fi down on 2nd floor', 'LAN port dead in room', 'Very slow internet at night', 'Router keeps restarting'],
  furniture: ['Cot frame broken', 'Study table wobbling', 'Cupboard door off hinge', 'Window latch broken'],
  cleaning: ['Washroom not cleaned for 3 days', 'Garbage piling up near stairs', 'Corridor floor sticky'],
  mess: ['Insects found in dinner', 'Drinking water cooler dirty', 'Plates not washed properly'],
  security: ['Main gate light not working', 'Room door lock jammed', 'CCTV camera facing wall'],
  other: ['Notice board glass broken', 'Washing machine out of order'],
};
const STAFF_FOR = { electrical: 's_ravi', plumbing: 's_selvam', network: 's_anand', furniture: 's_ravi', cleaning: 's_selvam', mess: 's_selvam', security: 's_ravi', other: 's_ravi' };

function seed() {
  const r = rng(42);
  const students = USERS.filter((u) => u.role === 'student');
  const cats = Object.keys(POOL);
  const list = [];
  let n = 0;
  const t = Date.now();
  for (let i = 0; i < 34; i++) {
    const cat = cats[Math.floor(r() * cats.length)];
    const title = POOL[cat][Math.floor(r() * POOL[cat].length)];
    const stu = students[Math.floor(r() * students.length)];
    const age = Math.floor(r() * 27 * DAY) + Math.floor(r() * 10) * HOUR;
    const createdAt = t - age;
    const ageDays = age / DAY;
    const roll = r();
    let status = 'open';
    if (ageDays > 12) status = roll < 0.78 ? 'resolved' : roll < 0.9 ? 'in_progress' : roll < 0.95 ? 'rejected' : 'open';
    else if (ageDays > 5) status = roll < 0.5 ? 'resolved' : roll < 0.78 ? 'in_progress' : 'open';
    else status = roll < 0.18 ? 'resolved' : roll < 0.42 ? 'in_progress' : 'open';
    const staffId = STAFF_FOR[cat];
    const staff = USERS.find((u) => u.id === staffId);
    const assigned = status !== 'open' || r() < 0.35;
    const fixAfter = Math.min(age - HOUR, (0.4 + r() * 8) * DAY);
    const resolvedAt = status === 'resolved' || status === 'rejected' ? createdAt + Math.max(HOUR, fixAfter) : null;
    const priority = r() < 0.12 ? 'urgent' : r() < 0.3 ? 'high' : r() < 0.15 ? 'low' : 'normal';
    const upvotes = students.filter(() => r() < 0.28).map((u) => u.id);
    const timeline = [{ at: createdAt, by: stu.name, role: 'student', text: 'Complaint filed', note: '', status: 'open' }];
    if (assigned) timeline.push({ at: createdAt + 3 * HOUR, by: 'Mrs. Lakshmi (Warden)', role: 'warden', text: `Assigned to ${staff.name}`, note: '', status: 'open' });
    if (status !== 'open') timeline.push({ at: createdAt + 6 * HOUR, by: staff.name, role: 'staff', text: 'Status: Open → In progress', note: '', status: 'in_progress' });
    if (status === 'resolved') timeline.push({ at: resolvedAt, by: staff.name, role: 'staff', text: 'Status: In progress → Resolved', note: 'Fixed and checked with the student.', status: 'resolved' });
    if (status === 'rejected') timeline.push({ at: resolvedAt, by: 'Mrs. Lakshmi (Warden)', role: 'warden', text: 'Status: Open → Rejected', note: 'Duplicate of an earlier complaint.', status: 'rejected' });
    const comments = r() < 0.25 ? [{ at: createdAt + 5 * HOUR, uid: students[0].id, name: students[0].name, role: 'student', text: 'Same issue in our room too.' }] : [];
    list.push({
      id: `c_${++n}`,
      title,
      description: `${title}. Please check as soon as possible. It has been affecting daily use of the room.`,
      category: cat,
      priority,
      block: stu.block,
      room: stu.room,
      photo: '',
      status,
      assignedTo: assigned ? staffId : null,
      assignedToName: assigned ? staff.name : null,
      createdBy: stu.id,
      createdByName: stu.name,
      createdAt,
      updatedAt: resolvedAt || createdAt + 6 * HOUR,
      resolvedAt,
      upvotes,
      comments,
      timeline,
    });
  }
  return { users: USERS, complaints: list };
}

function load() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const db = seed();
  save(db);
  return db;
}
function save(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('Demo storage full', e);
  }
}
let db = load();
const emit = () => listeners.forEach((fn) => fn());
const sub = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const sessionUid = () => {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};

export default {
  mode: 'demo',

  onAuth(cb) {
    const push = () => cb(db.users.find((u) => u.id === sessionUid()) || null);
    push();
    return sub(push);
  },
  async signIn(email) {
    const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) throw new Error('No demo account with that email. Use a quick-login button or create an account.');
    localStorage.setItem(SESSION_KEY, u.id);
    emit();
  },
  async demoLogin(role) {
    const id = { student: 'u_aarav', staff: 's_ravi', warden: 'w_lakshmi' }[role];
    localStorage.setItem(SESSION_KEY, id);
    emit();
  },
  async signUp({ name, email, block, room }) {
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) throw new Error('That email is already registered.');
    const u = { id: `u_${Date.now()}`, name: name.trim(), email: email.trim(), role: 'student', block, room, photo: '', createdAt: Date.now() };
    db.users.push(u);
    save(db);
    localStorage.setItem(SESSION_KEY, u.id);
    emit();
  },
  async signOut() {
    localStorage.removeItem(SESSION_KEY);
    emit();
  },

  subscribeComplaints(cb) {
    const push = () => cb([...db.complaints].sort((a, b) => b.createdAt - a.createdAt));
    push();
    return sub(push);
  },
  subscribeUsers(cb) {
    const push = () => cb([...db.users]);
    push();
    return sub(push);
  },

  async createComplaint(data, user) {
    const t = Date.now();
    const c = {
      ...data,
      id: `c_${t}`,
      status: 'open',
      assignedTo: null,
      assignedToName: null,
      createdBy: user.id,
      createdByName: user.name,
      createdAt: t,
      updatedAt: t,
      resolvedAt: null,
      upvotes: [user.id],
      comments: [],
      timeline: [{ at: t, by: user.name, role: user.role, text: 'Complaint filed', note: '', status: 'open' }],
    };
    db.complaints.push(c);
    save(db);
    emit();
    return c.id;
  },
  async applyUpdate(id, patch, entry) {
    const c = db.complaints.find((x) => x.id === id);
    if (!c) return;
    Object.assign(c, patch);
    if (entry) c.timeline = [...c.timeline, entry];
    save(db);
    emit();
  },
  async addComment(id, comment) {
    const c = db.complaints.find((x) => x.id === id);
    c.comments = [...c.comments, comment];
    c.updatedAt = Date.now();
    save(db);
    emit();
  },
  async toggleUpvote(id, uid) {
    const c = db.complaints.find((x) => x.id === id);
    c.upvotes = c.upvotes.includes(uid) ? c.upvotes.filter((x) => x !== uid) : [...c.upvotes, uid];
    save(db);
    emit();
  },
  async deleteComplaint(id) {
    db.complaints = db.complaints.filter((c) => c.id !== id);
    save(db);
    emit();
  },
  async setUserRole(uid, role) {
    const u = db.users.find((x) => x.id === uid);
    if (u) u.role = role;
    save(db);
    emit();
  },
  async updateProfile(uid, patch) {
    const u = db.users.find((x) => x.id === uid);
    if (u) Object.assign(u, patch);
    save(db);
    emit();
  },
  resetDemo() {
    db = seed();
    save(db);
    emit();
  },
};

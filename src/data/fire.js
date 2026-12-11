// Firebase backend (Auth + Firestore). Photos are compressed and stored inside the complaint
// document, so no paid Storage bucket is needed.
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

const friendly = (e) => {
  const m = {
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/email-already-in-use': 'That email is already registered.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'That email address looks wrong.',
    'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
  }[e.code];
  return new Error(m || e.message);
};

export default {
  mode: 'firebase',

  onAuth(cb) {
    let unsubProfile = () => {};
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      unsubProfile();
      if (!fbUser) return cb(null);
      unsubProfile = onSnapshot(
        doc(db, 'users', fbUser.uid),
        (snap) => {
          if (snap.exists()) cb({ id: fbUser.uid, ...snap.data() });
        },
        () => cb(null),
      );
    });
    return () => {
      unsubProfile();
      unsub();
    };
  },
  async signIn(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      throw friendly(e);
    }
  },
  async signUp({ name, email, password, block, room }) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await setDoc(doc(db, 'users', cred.user.uid), {
        name: name.trim(),
        email: email.trim(),
        role: 'student',
        block,
        room,
        photo: '',
        createdAt: Date.now(),
      });
    } catch (e) {
      throw friendly(e);
    }
  },
  signOut: () => fbSignOut(auth),

  subscribeComplaints(cb) {
    return onSnapshot(
      query(collection(db, 'complaints'), orderBy('createdAt', 'desc')),
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error('complaints', e),
    );
  },
  subscribeUsers(cb) {
    return onSnapshot(
      collection(db, 'users'),
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => cb([]),
    );
  },

  async createComplaint(data, user) {
    const t = Date.now();
    const ref = await addDoc(collection(db, 'complaints'), {
      ...data,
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
    });
    return ref.id;
  },
  applyUpdate(id, patch, entry) {
    return updateDoc(doc(db, 'complaints', id), { ...patch, ...(entry ? { timeline: arrayUnion(entry) } : {}) });
  },
  addComment(id, comment) {
    return updateDoc(doc(db, 'complaints', id), { comments: arrayUnion(comment), updatedAt: Date.now() });
  },
  toggleUpvote(id, uid, has) {
    return updateDoc(doc(db, 'complaints', id), { upvotes: has ? arrayRemove(uid) : arrayUnion(uid) });
  },
  deleteComplaint: (id) => deleteDoc(doc(db, 'complaints', id)),
  setUserRole: (uid, role) => updateDoc(doc(db, 'users', uid), { role }),
  updateProfile: (uid, patch) => updateDoc(doc(db, 'users', uid), patch),
};

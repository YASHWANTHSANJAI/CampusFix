import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadBackend } from '../data';
import { buildUpdate } from '../lib/util';
import { useToast } from './ToastContext';

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const toast = useToast();
  const [backend, setBackend] = useState(null);
  const [user, setUser] = useState(undefined); // undefined = still loading
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadBackend().then(setBackend);
  }, []);

  useEffect(() => {
    if (!backend) return undefined;
    return backend.onAuth(setUser);
  }, [backend]);

  useEffect(() => {
    if (!backend || !user) {
      setComplaints([]);
      setUsers([]);
      setReady(false);
      return undefined;
    }
    const a = backend.subscribeComplaints((l) => {
      setComplaints(l);
      setReady(true);
    });
    const b = user.role !== 'student' ? backend.subscribeUsers(setUsers) : () => {};
    return () => {
      a();
      b();
    };
  }, [backend, user?.id, user?.role]);

  const safe = useCallback(
    async (fn, okMsg) => {
      try {
        const r = await fn();
        if (okMsg) toast(okMsg);
        return r;
      } catch (e) {
        console.error(e);
        toast(e.message || 'Something went wrong', 'err');
        return undefined;
      }
    },
    [toast],
  );

  const actions = useMemo(() => {
    if (!backend) return {};
    return {
      signIn: (...a) => backend.signIn(...a),
      signUp: (...a) => backend.signUp(...a),
      demoLogin: (r) => backend.demoLogin(r),
      signOut: () => backend.signOut(),
      createComplaint: (data) => safe(() => backend.createComplaint(data, user), 'Complaint filed. Everyone can now see it.'),
      change: (c, change, note) => {
        const u = buildUpdate(c, change, user, note);
        if (!u) return Promise.resolve();
        return safe(() => backend.applyUpdate(c.id, u.patch, u.entry), 'Updated');
      },
      comment: (c, text) =>
        safe(() => backend.addComment(c.id, { at: Date.now(), uid: user.id, name: user.name, role: user.role, text })),
      upvote: (c) => safe(() => backend.toggleUpvote(c.id, user.id, c.upvotes?.includes(user.id))),
      remove: (c) => safe(() => backend.deleteComplaint(c.id), 'Complaint deleted'),
      setRole: (uid, role) => safe(() => backend.setUserRole(uid, role), 'Role updated'),
      updateProfile: (patch) => safe(() => backend.updateProfile(user.id, patch), 'Profile saved'),
      resetDemo: () => backend.resetDemo?.(),
    };
  }, [backend, user, safe]);

  const staff = useMemo(() => users.filter((u) => u.role === 'staff'), [users]);

  const value = { backend, user, complaints, users, staff, ready, loading: user === undefined || !backend, ...actions };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

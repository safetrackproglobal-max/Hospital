// Session state + idle handling. The server signs people out after 15 minutes without requests; here we warn at 13
// minutes, keep the server session alive while the person is really active, and sign out locally at 15 minutes.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Modal } from 'antd';
import api, { store } from './api';

const Ctx = createContext(null);
export const useSession = () => useContext(Ctx);
const IDLE_MS = 15 * 60 * 1000;
const WARN_MS = 13 * 60 * 1000;
const PING_MS = 4 * 60 * 1000;

export function SessionProvider({ children }) {
  const [me, setMe] = useState(store.me());
  const [warn, setWarn] = useState(false);
  const lastActive = useRef(Date.now());
  const lastPing = useRef(Date.now());

  const signIn = useCallback((token, info) => { store.set(token, info); setMe(info); lastActive.current = Date.now(); lastPing.current = Date.now(); }, []);
  const signOut = useCallback(async (reason) => {
    try { if (store.token()) await api.post('/hosp/auth/logout'); } catch (e) { /* already ended */ }
    store.clear(); setMe(null); setWarn(false);
    window.location.assign(`/login${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`);
  }, []);
  const refresh = useCallback(async () => {
    const r = await api.get('/hosp/auth/session');
    store.set(null, r.data.me); setMe(r.data.me); lastPing.current = Date.now();
    return r.data.me;
  }, []);

  useEffect(() => {
    if (!me) return undefined;
    const mark = () => { lastActive.current = Date.now(); };
    const evs = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    evs.forEach((ev) => window.addEventListener(ev, mark, { passive: true }));
    const t = setInterval(() => {
      const idle = Date.now() - lastActive.current;
      if (idle >= IDLE_MS) { signOut('SESSION_IDLE'); return; }
      setWarn(idle >= WARN_MS);
      if (idle < PING_MS && Date.now() - lastPing.current >= PING_MS) refresh().catch(() => {});
    }, 15000);
    return () => { evs.forEach((ev) => window.removeEventListener(ev, mark)); clearInterval(t); };
  }, [me, refresh, signOut]);

  return (
    <Ctx.Provider value={{ me, signIn, signOut, refresh, setMe }}>
      {children}
      <Modal open={warn} title="Still there?" okText="Stay signed in" cancelText="Sign out" closable={false} maskClosable={false}
        onOk={() => { lastActive.current = Date.now(); setWarn(false); refresh().catch(() => {}); }} onCancel={() => signOut()}>
        For patient privacy you will be signed out in about 2 minutes without activity.
      </Modal>
    </Ctx.Provider>
  );
}

export const can = (me, roles) => !!me && roles.includes(me.role);
export const ROLE = {
  ADMIN: ['hospital_admin'],
  GOV: ['hospital_admin', 'medical_director', 'quality_officer'],
  CLINICAL: ['hospital_admin', 'medical_director', 'doctor', 'nurse', 'pharmacist', 'lab_scientist', 'radiographer', 'quality_officer', 'infection_control'],
};

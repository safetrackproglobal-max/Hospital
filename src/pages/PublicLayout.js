// Shared pieces of the public pages: header, footer, page title, scroll reveal, browser frame.
import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CloseOutlined, MailOutlined, MenuOutlined } from '@ant-design/icons';
import { HOSPITAL_EMAIL, PHOTO_CREDITS, TRIAL_DAYS } from '../lib/site';
import '../public.css';

export const useTitle = (t, d) => useEffect(() => {
  document.title = t;
  const m = document.querySelector('meta[name="description"]');
  if (m && d) m.setAttribute('content', d);
  const c = document.querySelector('link[rel="canonical"]');
  if (c) c.setAttribute('href', `https://hospital.safetrackproglobal.com${window.location.pathname === '/' ? '/' : window.location.pathname}`);
}, [t, d]);

// Fades a block in when it scrolls into view. Without IntersectionObserver (or with reduced motion) it is simply shown.
export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setSeen(true); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${seen ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>{children}</Tag>;
}

export const Frame = ({ src, alt, url = 'hospital.safetrackproglobal.com/app', className = '', eager = false, w = 1440, h = 720 }) => (
  <figure className={`frame ${className}`}>
    <div className="frame-bar"><i /><i /><i /><span>{url}</span></div>
    <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} width={w} height={h} />
  </figure>
);

export function Nav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 12);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={`pnav ${solid ? 'solid' : ''} ${open ? 'open' : ''}`}>
      <div className="pnav-in">
        <Link to="/" className="pbrand" aria-label="SafeTrack Hospital home"><span className="logo-mark">+</span><span>SafeTrack <b>Hospital</b></span></Link>
        <button type="button" className="pnav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <CloseOutlined /> : <MenuOutlined />}</button>
        <nav className="pnav-links">
          <NavLink to="/features">Features</NavLink>
          <NavLink to="/security">Security</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          <Link to="/login" className="pnav-signin">Sign in</Link>
          <Link to="/signup" className="pbtn pbtn-primary pbtn-sm">Start free trial</Link>
        </nav>
      </div>
    </header>
  );
}

export function Foot() {
  return (
    <footer className="pfoot">
      <div className="pfoot-in">
        <div className="pfoot-brand">
          <Link to="/" className="pbrand"><span className="logo-mark">+</span><span>SafeTrack <b>Hospital</b></span></Link>
          <p>Hospital management with patient safety built in. Free for {TRIAL_DAYS} days.</p>
          <a className="pfoot-mail" href={`mailto:${HOSPITAL_EMAIL}`}><MailOutlined /> {HOSPITAL_EMAIL.replace('@', '@\u200b')}</a>
        </div>
        <div><h4>Product</h4><Link to="/features">Features</Link><Link to="/security">Security</Link><Link to="/signup">Create an account</Link><Link to="/login">Sign in</Link></div>
        <div><h4>Solutions</h4><Link to="/incident-reporting">Incident reporting</Link><Link to="/medication-safety">Medication safety</Link><Link to="/medical-equipment-maintenance">Equipment maintenance</Link><Link to="/hospital-asset-management">Assets and inventory</Link><Link to="/staff-speak-up">Staff speak-up</Link></div>
        <div><h4>Help</h4><Link to="/contact">Contact the hospital team</Link><Link to="/forgot-password">Forgot password</Link><Link to="/contact#security">Report a security concern</Link></div>
        <div><h4>Legal</h4><a href="https://www.safetrackproglobal.com/privacy">Privacy policy</a><a href="https://www.safetrackproglobal.com/terms">Terms</a><a href="https://www.safetrackproglobal.com" rel="noopener">SafeTrack Pro Global</a></div>
      </div>
      <div className="pfoot-base">
        <span>© {new Date().getFullYear()} SafeTrack Pro Global. SafeTrack Hospital is a SafeTrack Pro Global product.</span>
        <details>
          <summary>Photo credits</summary>
          <p>Photos from Wikimedia Commons: {PHOTO_CREDITS.map((c, i) => <span key={c.slug}>{i ? '; ' : ''}<a href={c.page} rel="noopener noreferrer" target="_blank">{c.what}</a> ({c.lic})</span>)}. Product screens show the demo hospital with made-up patients.</p>
        </details>
      </div>
    </footer>
  );
}

export const Page = ({ children, className = '' }) => (
  <div className={`pub2 ${className}`}><Nav /><main id="main">{children}</main><Foot /></div>
);

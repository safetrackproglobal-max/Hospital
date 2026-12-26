// Public pages: home, features, security, contact. Only what the product really does; no certification claims.
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOutlined, ArrowRightOutlined, AuditOutlined, BarChartOutlined, BellOutlined, CheckCircleFilled, ClockCircleOutlined,
  ClusterOutlined, DashboardOutlined, ExperimentOutlined, EyeInvisibleOutlined, FileProtectOutlined, FileSearchOutlined, HeartOutlined,
  HomeOutlined, IdcardOutlined, KeyOutlined, LockOutlined, MailOutlined, MedicineBoxOutlined, SafetyCertificateOutlined, SolutionOutlined,
  TeamOutlined, ToolOutlined, WarningOutlined,
} from '@ant-design/icons';
import { Foot, Frame, Nav, Page, Reveal, useTitle } from './PublicLayout';
import { HOSPITAL_EMAIL, TRIAL_DAYS, news2 } from '../lib/site';
import { FAQ, FEATURE_GROUPS, MODULES, PAGES, SEC_GROUPS, SOLUTIONS } from '../lib/publicContent';

export { SOLUTIONS };

const IMG = (n) => `/img/${n}.webp`;
const ICON = { AlertOutlined: <AlertOutlined />, AuditOutlined: <AuditOutlined />, BarChartOutlined: <BarChartOutlined />, ClusterOutlined: <ClusterOutlined />, DashboardOutlined: <DashboardOutlined />, EyeInvisibleOutlined: <EyeInvisibleOutlined />, FileProtectOutlined: <FileProtectOutlined />, HeartOutlined: <HeartOutlined />, HomeOutlined: <HomeOutlined />, KeyOutlined: <KeyOutlined />, LockOutlined: <LockOutlined />, MedicineBoxOutlined: <MedicineBoxOutlined />, SafetyCertificateOutlined: <SafetyCertificateOutlined />, SolutionOutlined: <SolutionOutlined />, TeamOutlined: <TeamOutlined />, ToolOutlined: <ToolOutlined /> };
const APP = (n) => `/img/app/${n}.webp`;

const Ecg = () => (
  <svg className="ecg" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 70 H260 l18 -6 l14 6 H360 l10 -48 l14 92 l12 -64 l10 20 H560 l16 -8 l14 8 H760 l10 -48 l14 92 l12 -64 l10 20 H960 l16 -8 l14 8 H1200" />
  </svg>
);

const Check = ({ children }) => <li><CheckCircleFilled /> <span>{children}</span></li>;

const ROLES = [
  { img: 'consultation', t: 'Doctors and nurses', d: 'The whole chart in one place: notes, observations with NEWS2, results, imaging and medications. Allergies sit at the top of every chart in red.' },
  { img: 'laboratory', t: 'Laboratory and imaging', d: 'Lab scientists enter and sign off results and can flag a critical one. Radiographers record studies, findings and impressions.' },
  { img: 'surgical-team', t: 'Quality and infection control', d: 'Adverse events, infection protocols, surveillance, inspections and the compliance register, with reports for the board.' },
];

// ------------------------------------------------------------------ NEWS2 example (public, no data sent anywhere)
const N2_PARAMS = [
  { k: 'rr', label: 'Respiration rate', unit: '/min', min: 4, max: 40, step: 1, part: 'respiration' },
  { k: 'spo2', label: 'Oxygen saturation (SpO2)', unit: '%', min: 80, max: 100, step: 1, part: 'spo2' },
  { k: 'sbp', label: 'Systolic blood pressure', unit: 'mmHg', min: 60, max: 240, step: 1, part: 'systolic_bp' },
  { k: 'hr', label: 'Pulse', unit: '/min', min: 30, max: 170, step: 1, part: 'pulse' },
  { k: 'temp', label: 'Temperature', unit: '°C', min: 34, max: 41, step: 0.1, part: 'temperature' },
];
const RISK_TEXT = { low: 'Low', 'low-medium': 'Low-medium', medium: 'Medium', high: 'High' };

function News2Demo() {
  const [v, setV] = useState({ rr: 24, spo2: 92, sbp: 102, hr: 112, temp: 38.6, o2: true, acvpu: 'A' });
  const r = useMemo(() => news2(v), [v]);
  const set = (k, x) => setV((o) => ({ ...o, [k]: x }));
  const C = 2 * Math.PI * 52;
  return (
    <div className="n2">
      <div className="n2-inputs">
        {N2_PARAMS.map((p) => (
          <label key={p.k} className="n2-row">
            <span className="n2-label">{p.label}<b>{p.k === 'temp' ? Number(v[p.k]).toFixed(1) : v[p.k]} {p.unit}</b></span>
            <input type="range" min={p.min} max={p.max} step={p.step} value={v[p.k]} onChange={(e) => set(p.k, Number(e.target.value))} aria-label={p.label} />
            <span className={`n2-pt p${r.parts[p.part]}`} title="Points for this parameter">{r.parts[p.part]}</span>
          </label>
        ))}
        <div className="n2-row n2-toggles">
          <span className="n2-label">Breathing</span>
          <div className="seg">{[[false, 'Room air'], [true, 'On oxygen']].map(([val, t]) => <button type="button" key={t} className={v.o2 === val ? 'on' : ''} onClick={() => set('o2', val)}>{t}</button>)}</div>
          <span className={`n2-pt p${r.parts.oxygen}`}>{r.parts.oxygen}</span>
        </div>
        <div className="n2-row n2-toggles">
          <span className="n2-label">Consciousness (ACVPU)</span>
          <div className="seg">{['A', 'C', 'V', 'P', 'U'].map((x) => <button type="button" key={x} className={v.acvpu === x ? 'on' : ''} onClick={() => set('acvpu', x)} title={{ A: 'Alert', C: 'New confusion', V: 'Responds to voice', P: 'Responds to pain', U: 'Unresponsive' }[x]}>{x}</button>)}</div>
          <span className={`n2-pt p${r.parts.consciousness}`}>{r.parts.consciousness}</span>
        </div>
      </div>
      <div className={`n2-out risk-${r.risk}`} aria-live="polite">
        <svg viewBox="0 0 120 120" className="n2-ring" aria-hidden="true">
          <circle cx="60" cy="60" r="52" className="bg" />
          <circle cx="60" cy="60" r="52" className="fg" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(r.total, 20) / 20) }} />
        </svg>
        <div className="n2-score"><b>{r.total}</b><span>NEWS2</span></div>
        <div className="n2-risk">{RISK_TEXT[r.risk]} risk</div>
        <p>{r.response}</p>
        <small>Example only, for adults (SpO2 scale 1). Not for clinical use, children or pregnancy. In SafeTrack Hospital the score is worked out on the server for every full set of observations.</small>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ home
export function Landing() {
  useTitle(PAGES.home.title, PAGES.home.desc);
  return (
    <Page className="home">
      <section className="hero2">
        <div className="hero2-bg" aria-hidden="true"><span className="blob b1" /><span className="blob b2" /><span className="blob b3" /><div className="grid" /></div>
        <div className="hero2-in">
          <div className="hero2-copy">
            <span className="chip"><span className="dot" /> For hospitals, clinics and diagnostic centres</span>
            <h1>Run a safer hospital from <span className="grad">one secure system</span></h1>
            <p className="lead2">{PAGES.home.lead}</p>
            <div className="cta-row">
              <Link to="/signup" className="pbtn pbtn-primary pbtn-lg">Start your {TRIAL_DAYS}-day free trial <ArrowRightOutlined /></Link>
              <Link to="/features" className="pbtn pbtn-ghost pbtn-lg">Explore the features</Link>
            </div>
            <ul className="hero2-points"><Check>Free for {TRIAL_DAYS} days</Check><Check>Set up in one sitting</Check><Check>Your own hospital space</Check></ul>
          </div>
          <div className="hero2-visual">
            <Frame src={APP('dashboard')} alt="SafeTrack Hospital dashboard with patients, bed occupancy, adverse events and system health" eager />
            <div className="float f1"><span className="tag-high">10 · high</span><div><b>NEWS2 alert</b><small>Doctors notified for bed 1</small></div></div>
            <div className="float f2"><KeyOutlined /><div><b>Two-factor sign-in</b><small>Required for every user</small></div></div>
            <div className="float f3"><AuditOutlined /><div><b>Audit log</b><small>Hash chain intact</small></div></div>
          </div>
        </div>
        <Ecg />
      </section>

      <section className="facts">
        {[['2-step', 'sign-in for every user'], ['15 min', 'idle sign-out'], ['11', 'staff roles'], ['30+', 'record types'], ['Every', 'view written to the audit log']].map(([a, b], i) => (
          <Reveal key={b} className="fact" delay={i * 70}><b>{a}</b><span>{b}</span></Reveal>
        ))}
      </section>

      <section className="psec">
        <Reveal className="psec-head"><span className="eyebrow">One system</span><h2>Everything the hospital runs on, in one place</h2>
          <p>Stop chasing paper forms, spreadsheets and separate tools. Clinical work, patient safety, quality and operations share the same records, the same staff accounts and the same audit trail.</p></Reveal>
        <div className="mods">{MODULES.map((m, i) => (
          <Reveal key={m.t} className="mod" delay={(i % 3) * 80}><div className="mod-icon">{ICON[m.icon]}</div><h3>{m.to ? <Link to={m.to}>{m.t}</Link> : m.t}</h3><p>{m.d}</p></Reveal>
        ))}</div>
        <Reveal className="center"><Link to="/features" className="pbtn pbtn-outline">See all features <ArrowRightOutlined /></Link></Reveal>
      </section>

      <section className="psec spot">
        <Reveal className="spot-copy">
          <span className="eyebrow">Patient chart</span>
          <h2>The whole patient on one screen</h2>
          <p>Notes, observations, results, imaging, medications, history and allergies sit in tabs on one chart, so nobody has to ask where something was written down.</p>
          <ul className="ticks">
            <Check>Allergies are shown in red at the top of every chart</Check>
            <Check>Every change keeps the earlier version, with who made it and when</Check>
            <Check>A record entered in error stays in the history with the reason, never silently deleted</Check>
            <Check>Works on a phone on the ward as well as on a desktop</Check>
          </ul>
        </Reveal>
        <Reveal className="spot-visual" delay={120}>
          <Frame src={APP('chart-notes')} alt="Patient chart with clinical notes, allergies in red and tabs for vital signs, labs, imaging and medications" w={1166} h={504} />
          <img className="phone" src={APP('chart-phone')} alt="The patient chart on a phone" loading="lazy" width="390" height="844" />
        </Reveal>
      </section>

      <section className="psec n2-sec">
        <Reveal className="psec-head"><span className="eyebrow">Early warning</span><h2>NEWS2, worked out for you</h2>
          <p>When a nurse records a full set of observations, SafeTrack Hospital scores it on the National Early Warning Score 2 and shows the response the score calls for. A score of 5 or more alerts the doctors at once. Try it with the sliders below.</p></Reveal>
        <Reveal delay={100}><News2Demo /></Reveal>
        <Reveal className="spot-wide" delay={150}><Frame src={APP('chart-vitals')} alt="Vital signs on the patient chart with NEWS2 scores of 4 (low) and 10 (high)" w={1440} h={600} /></Reveal>
      </section>

      <section className="psec spot rev">
        <Reveal className="spot-copy">
          <span className="eyebrow">Patient safety</span>
          <h2>Learn from every adverse event</h2>
          <p>Falls, medication errors and near misses are reported by whoever saw them, in under a minute. Quality staff then investigate, and the event can only be closed with a root cause and the actions taken, so the same thing is less likely to happen again.</p>
          <ul className="ticks">
            <Check>Any member of staff can report; the quality officer, medical director or administrator closes it</Check>
            <Check>Severity, type and date on every event, with a unique number</Check>
            <Check>Patient safety reports for the month, made from the records</Check>
          </ul>
        </Reveal>
        <Reveal className="spot-visual" delay={120}><Frame src={APP('adverse-events')} alt="Adverse events list with a fall and a medication error, each with a Close button" w={1166} h={324} /></Reveal>
      </section>

      <section className="psec spot">
        <Reveal className="spot-copy">
          <span className="eyebrow">Operations</span>
          <h2>Know where every bed is</h2>
          <p>Beds are listed by department and ward with their status and the patient in them. Admitting a patient takes the bed; discharging frees it. Occupancy is on the dashboard for everyone who needs it.</p>
          <ul className="ticks">
            <Check>Departments with their own heads, locations and risk levels</Check>
            <Check>Medical equipment with maintenance and calibration due dates</Check>
            <Check>Clinical waste by stream, quantity and contractor</Check>
          </ul>
        </Reveal>
        <Reveal className="spot-visual" delay={120}><Frame src={APP('beds')} alt="Beds by department and ward with status and patient name" w={1166} h={514} /></Reveal>
      </section>

      <section className="psec people">
        <Reveal className="psec-head"><span className="eyebrow">Built around people</span><h2>Each role sees what the job needs</h2>
          <p>Eleven roles, from doctor and nurse to pharmacist, radiographer, reception and quality officer. The server checks the role on every request, not just the menu.</p></Reveal>
        <div className="people-grid">{ROLES.map((r, i) => (
          <Reveal key={r.t} className="pcard" delay={i * 100}>
            <div className="pcard-img"><img src={IMG(r.img)} alt="" loading="lazy" width="1200" height="750" /></div>
            <div className="pcard-body"><h3>{r.t}</h3><p>{r.d}</p></div>
          </Reveal>
        ))}</div>
      </section>

      <section className="secband">
        <div className="secband-in">
          <Reveal className="secband-copy">
            <span className="eyebrow light">Security</span>
            <h2>Patient data protected at every step</h2>
            <p>Hospital records are among the most sensitive data there is. Protection is built into how people sign in, what they can open and how every action is recorded.</p>
            <Link to="/security" className="pbtn pbtn-light">How security works <ArrowRightOutlined /></Link>
          </Reveal>
          <div className="secband-grid">
            {[[<KeyOutlined />, 'Two-factor for everyone', 'No one opens a patient record with a password alone.'],
              [<ClockCircleOutlined />, 'Short sessions', 'Signed out after 15 minutes without activity and after 8 hours at most.'],
              [<LockOutlined />, 'Encrypted records', 'Patient details and clinical content are encrypted in the database.'],
              [<AuditOutlined />, 'Tamper-evident audit', 'Who opened which record, when and from where, in a chained log.']].map(([ic, t, d], i) => (
              <Reveal key={t} className="secitem" delay={i * 80}>{ic}<h3>{t}</h3><p>{d}</p></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="psec">
        <Reveal className="psec-head"><span className="eyebrow">Getting started</span><h2>Up and running in three steps</h2></Reveal>
        <ol className="steps2">
          {[['Create the hospital account', 'Enter the hospital name and your details, then confirm your e-mail address.'],
            ['Secure your sign-in', 'Set up two-factor sign-in with an authenticator app and keep your recovery codes safe.'],
            ['Add your hospital and team', 'Add departments and beds, then invite doctors, nurses and other staff by e-mail with their roles.']].map(([t, d], i) => (
            <Reveal as="li" key={t} delay={i * 120}><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>
          ))}
        </ol>
      </section>

      <section className="psec faq">
        <Reveal className="psec-head"><span className="eyebrow">Questions</span><h2>Frequently asked questions</h2></Reveal>
        <div className="faq-list">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        <p className="center muted">Something else? Write to <a href={`mailto:${HOSPITAL_EMAIL}`}>{HOSPITAL_EMAIL}</a>.</p>
      </section>

      <CtaBand />
    </Page>
  );
}

const CtaBand = () => (
  <section className="ctaband" style={{ backgroundImage: `linear-gradient(100deg, rgba(8,30,60,.94) 0%, rgba(11,92,171,.82) 100%), url(${IMG('hospital-lobby')})` }}>
    <Reveal className="ctaband-in">
      <h2>Bring patient safety into every shift</h2>
      <p>Create your hospital account today. The first {TRIAL_DAYS} days are free.</p>
      <div className="cta-row center"><Link to="/signup" className="pbtn pbtn-light pbtn-lg">Create a hospital account <ArrowRightOutlined /></Link><Link to="/contact" className="pbtn pbtn-ghost pbtn-lg">Talk to us</Link></div>
    </Reveal>
  </section>
);

const PageHero = ({ eyebrow, title, lead, img }) => (
  <section className="phero" style={img ? { backgroundImage: `linear-gradient(100deg, rgba(8,30,60,.95) 0%, rgba(8,30,60,.78) 55%, rgba(11,92,171,.55) 100%), url(${IMG(img)})` } : undefined}>
    <div className="phero-in"><span className="eyebrow light">{eyebrow}</span><h1>{title}</h1><p>{lead}</p></div>
    <Ecg />
  </section>
);

// ------------------------------------------------------------------ features
export function Features() {
  useTitle(PAGES.features.title, PAGES.features.desc);
  return (
    <Page>
      <PageHero eyebrow={PAGES.features.eyebrow} title={PAGES.features.h1} img="operating-room" lead={PAGES.features.lead} />
      <nav className="jump" aria-label="Feature groups">{FEATURE_GROUPS.map((g) => <a key={g.id} href={`#${g.id}`}>{ICON[g.icon]} {g.t}</a>)}</nav>
      {FEATURE_GROUPS.map((g, gi) => (
        <section key={g.id} id={g.id} className={`psec fgroup ${gi % 2 ? 'alt' : ''}`}>
          <Reveal className="fgroup-head"><div className="mod-icon big">{ICON[g.icon]}</div><div><h2>{g.t}</h2><p>{g.lead}</p></div></Reveal>
          <div className="fitems">{g.items.map(([t, d], i) => <Reveal key={t} className="fitem" delay={(i % 3) * 60}><h3>{t}</h3><p>{d}</p></Reveal>)}</div>
          {g.id === 'clinical' && <Reveal className="spot-wide"><Frame src={APP('chart-vitals')} alt="Vital signs with NEWS2 scores on the patient chart" w={1440} h={600} /></Reveal>}
          {g.id === 'operations' && <Reveal className="spot-wide"><Frame src={APP('beds')} alt="Beds by department and ward" w={1166} h={514} /></Reveal>}
        </section>
      ))}
      <CtaBand />
    </Page>
  );
}

// ------------------------------------------------------------------ security
export function SecurityPublic() {
  useTitle(PAGES.security.title, PAGES.security.desc);
  return (
    <Page>
      <PageHero eyebrow={PAGES.security.eyebrow} title={PAGES.security.h1} img="surgical-team" lead={PAGES.security.lead} />
      {SEC_GROUPS.map((g, gi) => (
        <section key={g.t} className={`psec fgroup ${gi % 2 ? 'alt' : ''}`}>
          <Reveal className="fgroup-head"><div className="mod-icon big">{ICON[g.icon]}</div><div><h2>{g.t}</h2></div></Reveal>
          <div className="fitems">{g.items.map(([t, d], i) => <Reveal key={t} className="fitem" delay={(i % 3) * 60}><h3>{t}</h3><p>{d}</p></Reveal>)}</div>
        </section>
      ))}
      <section className="psec">
        <div className="two">
          <Reveal className="note-card"><SolutionOutlined className="note-icon" /><h2>Standards</h2>
            <p>The controls follow the HIPAA Security Rule and ISO/IEC 27001 practices. No certification is claimed. Your hospital stays responsible for its own compliance, for who it invites and for the devices staff use.</p></Reveal>
          <Reveal className="note-card" delay={100} id="report"><WarningOutlined className="note-icon" /><h2>Report a security concern</h2>
            <p>If you think you have found a weakness, or that patient data may have been exposed, write to <a href={`mailto:${HOSPITAL_EMAIL}?subject=Security%20concern`}>{HOSPITAL_EMAIL}</a> with what you saw and when. Please do not include patient details in the e-mail.</p></Reveal>
        </div>
      </section>
      <CtaBand />
    </Page>
  );
}

// ------------------------------------------------------------------ contact
export function Contact() {
  useTitle(PAGES.contact.title, PAGES.contact.desc.replace('Contact the SafeTrack Hospital team', `Contact the SafeTrack Hospital team at ${HOSPITAL_EMAIL}`));
  const topics = [
    [<IdcardOutlined />, 'Accounts and sign-in', 'Trouble with two-factor sign-in, recovery codes, invites or a locked account. Say which hospital you belong to and the e-mail you sign in with.'],
    [<BellOutlined />, 'Setting up your hospital', 'Questions about departments, beds, roles and inviting staff, or bringing your existing records across.'],
    [<FileSearchOutlined />, 'Features and ideas', 'Something not working as expected, or a feature your wards need. Screenshots help, as long as they show no patient details.'],
    [<ExperimentOutlined />, 'Trials and pricing', `What happens after the ${TRIAL_DAYS}-day trial, and pricing questions for your hospital.`],
  ];
  return (
    <Page>
      <PageHero eyebrow={PAGES.contact.eyebrow} title={PAGES.contact.h1} img="xray-review" lead={PAGES.contact.lead} />
      <section className="psec">
        <div className="contact-main">
          <Reveal className="mailcard">
            <MailOutlined className="mailcard-icon" />
            <h2>E-mail us</h2>
            <a className="mailcard-addr" href={`mailto:${HOSPITAL_EMAIL}`}>{HOSPITAL_EMAIL.replace('@', '@\u200b')}</a>
            <p>We reply by e-mail. For anything about a specific account, write from the e-mail address you sign in with.</p>
            <div className="warnbox"><WarningOutlined /> Never send patient details by e-mail. Refer to a record by its MRN or event number instead.</div>
          </Reveal>
          <div className="topics">{topics.map(([ic, t, d], i) => <Reveal key={t} className="topic" delay={i * 70}>{ic}<div><h3>{t}</h3><p>{d}</p></div></Reveal>)}</div>
        </div>
      </section>
      <section className="psec alt" id="security">
        <Reveal className="note-card wide"><LockOutlined className="note-icon" /><h2>Security concerns</h2>
          <p>To report a weakness or a possible exposure of patient data, write to <a href={`mailto:${HOSPITAL_EMAIL}?subject=Security%20concern`}>{HOSPITAL_EMAIL}</a> with “Security concern” in the subject, what you saw and when. Your hospital administrator can also record it in the security incident log inside SafeTrack Hospital.</p></Reveal>
      </section>
      <section className="psec">
        <Reveal className="note-card wide"><TeamOutlined className="note-icon" /><h2>Staff at a hospital already using SafeTrack?</h2>
          <p>For a new invite, a role change or a reset of two-factor sign-in, ask your hospital administrator first. They can do it straight away from Staff and invites.</p>
          <div className="cta-row"><Link to="/login" className="pbtn pbtn-primary">Sign in</Link><Link to="/forgot-password" className="pbtn pbtn-outline">Forgot password</Link></div></Reveal>
      </section>
    </Page>
  );
}

export { Nav, Foot };

// ------------------------------------------------------------------ solution pages (one per search need)
const useFaqSchema = (faq) => useEffect(() => {
  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.text = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  document.head.appendChild(el);
  return () => el.remove();
}, [faq]);

export function SolutionPage({ slug }) {
  const s = SOLUTIONS[slug];
  useTitle(s.seoTitle, s.seoDesc);
  useFaqSchema(s.faq);
  return (
    <Page>
      <PageHero eyebrow={s.eyebrow} title={s.title} img={s.img} lead={s.lead} />
      <section className="psec">
        <Reveal className="psec-head"><span className="eyebrow">What you get</span><h2>{s.nav} in SafeTrack Hospital</h2></Reveal>
        <div className="fitems">{s.features.map(([t, d], i) => <Reveal key={t} className="fitem" delay={(i % 3) * 60}><h3>{t}</h3><p>{d}</p></Reveal>)}</div>
        {s.shot && <Reveal className={`spot-wide ${s.shot[1] < 900 ? 'narrow' : ''}`}><Frame src={APP(s.shot[0])} alt={s.shot[3]} w={s.shot[1]} h={s.shot[2]}
          url={s.shot[0] === 'speakup' ? 'hospital.safetrackproglobal.com/speak-up' : undefined} /></Reveal>}
      </section>
      <section className="psec alt">
        <Reveal className="psec-head"><span className="eyebrow">How it works</span><h2>From the first report to the result</h2></Reveal>
        <ol className="steps2 four">{s.steps.map(([t, d], i) => <Reveal as="li" key={t} delay={i * 100}><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>)}</ol>
      </section>
      <section className="psec faq">
        <Reveal className="psec-head"><span className="eyebrow">Questions</span><h2>Frequently asked questions</h2></Reveal>
        <div className="faq-list">{s.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        <p className="center muted">See also: {Object.entries(SOLUTIONS).filter(([k]) => k !== slug).map(([k, x], i) => <span key={k}>{i ? ' · ' : ''}<Link to={`/${k}`}>{x.nav}</Link></span>)}</p>
      </section>
      <CtaBand />
    </Page>
  );
}

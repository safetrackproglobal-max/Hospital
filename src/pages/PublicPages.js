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

const IMG = (n) => `/img/${n}.webp`;
const APP = (n) => `/img/app/${n}.webp`;

const Ecg = () => (
  <svg className="ecg" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 70 H260 l18 -6 l14 6 H360 l10 -48 l14 92 l12 -64 l10 20 H560 l16 -8 l14 8 H760 l10 -48 l14 92 l12 -64 l10 20 H960 l16 -8 l14 8 H1200" />
  </svg>
);

const Check = ({ children }) => <li><CheckCircleFilled /> <span>{children}</span></li>;

const MODULES = [
  { icon: <MedicineBoxOutlined />, t: 'Patient records', d: 'Admissions, notes, vital signs, lab results, imaging, medications, history and allergies, all on one chart.' },
  { icon: <HeartOutlined />, t: 'NEWS2 early warning', d: 'Each full set of observations is scored on NEWS2. A score of 5 or more alerts the doctors straight away.' },
  { icon: <AlertOutlined />, t: 'Incident reporting', d: 'Report incidents and near misses in a minute. Triage, investigation, actions and duty of candour before closing.', to: '/incident-reporting' },
  { icon: <SafetyCertificateOutlined />, t: 'Infection prevention', d: 'Protocols with audit dates and compliance, disease surveillance, risk assessments and inspections.' },
  { icon: <HomeOutlined />, t: 'Beds and departments', d: 'Every bed by ward and status, the patient in it, and occupancy on the dashboard.' },
  { icon: <BarChartOutlined />, t: 'Quality and compliance', d: 'Quality indicators against targets, safety goals, accreditations and a compliance register with a score.' },
  { icon: <ToolOutlined />, t: 'Equipment maintenance', d: 'Maintenance and calibration plans, work orders, QR fault reporting and safety checks before reuse.', to: '/medical-equipment-maintenance' },
  { icon: <SafetyCertificateOutlined />, t: 'Medication safety', d: 'Allergy checks when prescribing, pharmacist verification, a dose record and second checks for high-alert medicines.', to: '/medication-safety' },
  { icon: <ClusterOutlined />, t: 'Assets and inventory', d: 'An asset register with book value, and stock by batch and expiry with a reorder list.', to: '/hospital-asset-management' },
  { icon: <SolutionOutlined />, t: 'Staff speak-up', d: 'Anonymous or named concerns from a QR poster, read only by named guardians, with two-way follow-up.', to: '/staff-speak-up' },
  { icon: <TeamOutlined />, t: 'Staff, roles and skills', d: 'Invite staff by e-mail into one of 11 roles, and track competencies with expiry dates.' },
  { icon: <DashboardOutlined />, t: 'Reports and dashboards', d: 'Patient safety, quality, compliance and occupancy reports made from the records themselves.' },
];

const ROLES = [
  { img: 'consultation', t: 'Doctors and nurses', d: 'The whole chart in one place: notes, observations with NEWS2, results, imaging and medications. Allergies sit at the top of every chart in red.' },
  { img: 'laboratory', t: 'Laboratory and imaging', d: 'Lab scientists enter and sign off results and can flag a critical one. Radiographers record studies, findings and impressions.' },
  { img: 'surgical-team', t: 'Quality and infection control', d: 'Adverse events, infection protocols, surveillance, inspections and the compliance register, with reports for the board.' },
];

const FAQ = [
  ['Who is SafeTrack Hospital for?', 'Hospitals, clinics and diagnostic centres that want patient records and patient safety work in one system, instead of spread over paper, spreadsheets and separate tools.'],
  ['How long does it take to start?', `You can create the hospital account, set up two-factor sign-in and add your first departments in one sitting. Then you invite staff by e-mail. The first ${TRIAL_DAYS} days are free.`],
  ['Does every member of staff need an account?', 'Yes. Each person joins by an invite from the hospital administrator, gets one of 11 roles and sets up two-factor sign-in. Shared logins are not possible, so the audit log always shows a real person.'],
  ['What does each role see?', 'Only what the job needs, and the server checks it on every request. For example, reception handles admissions and beds but cannot read clinical notes, and only lab staff and doctors enter lab results.'],
  ['Is patient data encrypted?', 'Yes. Patient details and clinical record content are encrypted in the database with keys kept apart from the data, and all traffic uses HTTPS.'],
  ['Is the software certified?', 'No certification is claimed. The controls follow the HIPAA Security Rule and ISO/IEC 27001 practices. Your hospital stays responsible for its own compliance, and we explain the controls in detail on the security page.'],
  ['Does it make clinical decisions?', 'No. NEWS2 scores, alerts and any AI features support qualified staff. They never replace clinical judgement.'],
  ['Is this separate from other SafeTrack products?', 'Yes. Hospital accounts work only on this site, and accounts from other SafeTrack sites cannot open patient data, including platform administrators.'],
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
  useTitle('SafeTrack Hospital | Hospital management software with patient safety built in',
    'Hospital management software with patient records, NEWS2 early warning, adverse events, infection control, beds and quality. Two-factor sign-in for every user, encrypted patient data and a tamper-evident audit log.');
  return (
    <Page className="home">
      <section className="hero2">
        <div className="hero2-bg" aria-hidden="true"><span className="blob b1" /><span className="blob b2" /><span className="blob b3" /><div className="grid" /></div>
        <div className="hero2-in">
          <div className="hero2-copy">
            <span className="chip"><span className="dot" /> For hospitals, clinics and diagnostic centres</span>
            <h1>Run a safer hospital from <span className="grad">one secure system</span></h1>
            <p className="lead2">Patient records, NEWS2 early warning, adverse events, infection control, beds and quality in one place, built for the people who work on the wards. Every user signs in with two factors, and every record that is opened is written to a tamper-evident audit log.</p>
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
          <Reveal key={m.t} className="mod" delay={(i % 3) * 80}><div className="mod-icon">{m.icon}</div><h3>{m.to ? <Link to={m.to}>{m.t}</Link> : m.t}</h3><p>{m.d}</p></Reveal>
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
const FEATURE_GROUPS = [
  { id: 'clinical', icon: <MedicineBoxOutlined />, t: 'Clinical care', lead: 'One chart per patient, written by the people who look after them.', items: [
    ['Admissions', 'Admit a patient to a department and bed with their details, diagnosis and contacts. Patient details are encrypted in the database.'],
    ['Clinical notes', 'Admission, progress and other notes with a summary, written by doctors and nurses. Every edit keeps the earlier version.'],
    ['Vital signs and NEWS2', 'Blood pressure, pulse, respiration, SpO2, oxygen, temperature and consciousness. A full set is scored on NEWS2; 5 or more alerts the doctors.'],
    ['Lab results', 'Tests from request to result. Lab scientists and doctors enter them, and a critical result is flagged on the chart.'],
    ['Imaging', 'Studies by modality and status, with findings and impressions recorded by radiographers and doctors.'],
    ['Medications and allergy checks', 'Prescriptions with dose, route and dose times, checked against the patient\'s allergies and drug classes before saving, and verified by a pharmacist.'],
    ['Medication administration record', 'Each dose given, refused, held or missed with a reason; second checks for high-alert medicines; a ward medication round with late doses.'],
    ['History and allergies', 'Diagnoses, allergies and past history with codes and dates. Active allergies appear in red at the top of the chart.'],
    ['Clinical protocols and trials', 'Protocols with versions and review dates; clinical trials with protocol numbers, phases and enrolment.'],
  ] },
  { id: 'safety', icon: <SafetyCertificateOutlined />, t: 'Patient and staff safety', lead: 'Report quickly, investigate properly and close with real actions.', items: [
    ['Incident reporting', 'Incidents and near misses from any member of staff. Triage within 2 days, investigation with contributing factors and five whys, actions with owners, duty of candour.'],
    ['Adverse events', 'Any member of staff reports; the quality officer, medical director or administrator investigates. An event closes only with a root cause and the actions taken.'],
    ['Infection prevention and control', 'Protocols per department with PPE requirements, cleaning procedures, compliance rates and audit dates.'],
    ['Disease surveillance', 'Notifiable diseases with cases, active cases, deaths and severity, kept by infection control and doctors.'],
    ['Risk assessments', 'Numbered assessments with an overall risk level and the date of the next review.'],
    ['Emergencies and emergency plans', 'Anyone can raise an emergency; plans are kept by type with their status.'],
    ['Staff safety, inspections and lab safety', 'Staff injuries and incidents, safety inspections by department, and laboratory safety checks.'],
  ] },
  { id: 'quality', icon: <BarChartOutlined />, t: 'Quality and compliance', lead: 'Know where you stand before an inspector asks.', items: [
    ['Quality indicators', 'Each indicator with its current value, target, benchmark and trend.'],
    ['Patient safety goals', 'Goals per department with the compliance rate against the target rate.'],
    ['Accreditations', 'Standards you are accredited against, with status, score and the next audit date.'],
    ['Compliance register', 'Requirements by standard with an owner and due date, and a compliance score.'],
    ['Patient feedback', 'Feedback by channel, rating and category, followed through to a status.'],
  ] },
  { id: 'operations', icon: <ClusterOutlined />, t: 'Operations', lead: 'Beds, departments, equipment and waste in the same system as the care.', items: [
    ['Beds and occupancy', 'Every bed by department, ward and status with the patient in it. Occupancy is on the dashboard.'],
    ['Departments', 'Heads of department, locations and risk levels, with figures per department.'],
    ['Medical equipment', 'A device register with tags, risk class, warranty and service contract; maintenance and calibration due dates.'],
    ['Maintenance and work orders', 'Plans for preventive maintenance, calibration and safety tests; work orders with parts from stock; QR tags for fault reports.'],
    ['Assets', 'Non-clinical assets with tags, custodians, book value and warranty dates.'],
    ['Inventory', 'Stock by batch and expiry, earliest expiry issued first, a reorder list, and every move on record.'],
    ['Waste records', 'Clinical waste by date, stream, quantity, disposal method and contractor, with hazardous waste marked.'],
  ] },
  { id: 'people', icon: <TeamOutlined />, t: 'People', lead: 'The right access for each person, and proof of their skills.', items: [
    ['Staff and invites', 'Invite staff by e-mail into one of 11 roles. Invites expire after 7 days. Change a role or switch an account off at any time.'],
    ['Staff competencies', 'Competencies by code, type and department with expiry dates, so lapsed training shows.'],
    ['Speak up', 'A QR poster for anonymous or named concerns, read only by named guardians, with two-way follow-up.'],
    ['Notifications', 'Alerts by role, such as a NEWS2 of 5 or more for doctors.'],
  ] },
  { id: 'governance', icon: <FileProtectOutlined />, t: 'Governance and reporting', lead: 'Evidence for your board, your regulators and your own staff.', items: [
    ['Audit log', 'Every view and change of hospital data with the person, record, time and IP address, in a hash chain you can check from the screen.'],
    ['Reports', 'Patient safety, quality, compliance, occupancy and other reports made from the records, not typed in by hand.'],
    ['Security controls and incidents', 'Your own control register by framework, and a security incident log that asks whether patient data was involved.'],
    ['Data standards', 'The data standards you use, with scope, version and status.'],
    ['Community health and sustainability', 'Outreach programmes with partners and beneficiaries, and sustainability figures against targets.'],
    ['System health', 'Uptime, server response, database and encryption status, all from measured figures only.'],
  ] },
];

export function Features() {
  useTitle('Features | SafeTrack Hospital',
    'Patient records, NEWS2 early warning, adverse events, infection control, disease surveillance, quality indicators, compliance, beds, equipment, staff roles, audit log and reports.');
  return (
    <Page>
      <PageHero eyebrow="Features" title="Everything your hospital needs, working together" img="operating-room"
        lead="Clinical care, patient safety, quality, operations, people and governance share one set of records, one set of staff accounts and one audit trail." />
      <nav className="jump" aria-label="Feature groups">{FEATURE_GROUPS.map((g) => <a key={g.id} href={`#${g.id}`}>{g.icon} {g.t}</a>)}</nav>
      {FEATURE_GROUPS.map((g, gi) => (
        <section key={g.id} id={g.id} className={`psec fgroup ${gi % 2 ? 'alt' : ''}`}>
          <Reveal className="fgroup-head"><div className="mod-icon big">{g.icon}</div><div><h2>{g.t}</h2><p>{g.lead}</p></div></Reveal>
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
const SEC_GROUPS = [
  { icon: <KeyOutlined />, t: 'Accounts and sign-in', items: [
    ['Separate hospital accounts', 'Hospital accounts work only on this site. Accounts from other SafeTrack sites cannot open patient data, and that includes platform administrators.'],
    ['Two-factor sign-in for everyone', 'Every user sets up an authenticator app before they can open anything. One-time recovery codes cover a lost phone, and a code can never be used twice.'],
    ['Strong passwords', 'At least 12 characters. Common passwords, simple sequences, your name and the hospital name are refused. Five wrong attempts lock the account for 15 minutes.'],
    ['Short sessions', 'You are warned after 13 minutes without activity and signed out at 15, and every session ends after 8 hours. Changing a password or role, or switching an account off, ends every session at once.'],
  ] },
  { icon: <EyeInvisibleOutlined />, t: 'Who can see what', items: [
    ['11 roles', 'Each role sees and changes only what the job needs. Reception handles admissions and beds but cannot read clinical notes; only lab staff and doctors enter lab results.'],
    ['Checked on the server', 'Permissions are checked on every request by the server, not just hidden in the menu, and a hospital can never see another hospital’s records.'],
    ['Invites only', 'Staff join by an invite from the hospital administrator that expires after 7 days. Nobody can sign themselves up into your hospital.'],
  ] },
  { icon: <LockOutlined />, t: 'Protecting the data', items: [
    ['Encryption', 'All traffic uses HTTPS with strict transport security. Patient details, clinical record content and two-factor secrets are encrypted in the database.'],
    ['No silent deletion', 'Clinical records are marked as entered in error with a reason instead of being deleted. Other deletions keep an encrypted copy.'],
    ['A locked-down website', 'The site sends a strict content security policy, refuses to be framed by other sites and sends no referrer, which limits the damage a malicious script or link could do.'],
  ] },
  { icon: <AuditOutlined />, t: 'Accountability', items: [
    ['Every view recorded', 'Each view and change of hospital data is written to the audit log with the person, the record, the time and the IP address.'],
    ['Tamper-evident', 'Each entry is chained to the one before it, so a changed or removed entry is detected. The database itself refuses edits to the log. Administrators can check the chain from the screen.'],
    ['Security incidents', 'A built-in log for security incidents asks whether patient data was involved, so a possible breach is handled as one.'],
  ] },
];

export function SecurityPublic() {
  useTitle('Security | SafeTrack Hospital',
    'How SafeTrack Hospital protects patient data: separate hospital accounts, two-factor sign-in for every user, 15-minute idle sign-out, 11 roles checked on the server, encrypted records and a tamper-evident audit log.');
  return (
    <Page>
      <PageHero eyebrow="Security" title="How we protect patient data" img="surgical-team"
        lead="Hospital records are among the most sensitive data there is. These are the controls built into SafeTrack Hospital, described as they work today." />
      {SEC_GROUPS.map((g, gi) => (
        <section key={g.t} className={`psec fgroup ${gi % 2 ? 'alt' : ''}`}>
          <Reveal className="fgroup-head"><div className="mod-icon big">{g.icon}</div><div><h2>{g.t}</h2></div></Reveal>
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
  useTitle('Contact | SafeTrack Hospital', `Contact the SafeTrack Hospital team at ${HOSPITAL_EMAIL} about accounts, sign-in, features, security concerns or setting up your hospital.`);
  const topics = [
    [<IdcardOutlined />, 'Accounts and sign-in', 'Trouble with two-factor sign-in, recovery codes, invites or a locked account. Say which hospital you belong to and the e-mail you sign in with.'],
    [<BellOutlined />, 'Setting up your hospital', 'Questions about departments, beds, roles and inviting staff, or bringing your existing records across.'],
    [<FileSearchOutlined />, 'Features and ideas', 'Something not working as expected, or a feature your wards need. Screenshots help, as long as they show no patient details.'],
    [<ExperimentOutlined />, 'Trials and pricing', `What happens after the ${TRIAL_DAYS}-day trial, and pricing questions for your hospital.`],
  ];
  return (
    <Page>
      <PageHero eyebrow="Contact" title="Talk to the hospital team" img="xray-review"
        lead="Questions about SafeTrack Hospital go to a separate hospital inbox, so they reach the people who look after hospital accounts." />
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

export const SOLUTIONS = {
  'incident-reporting': {
    shot: ['incidents', 1166, 688, 'Incident reporting dashboard with open incidents, triage and candour flags, reports per month and top categories'], 
    nav: 'Incident reporting', img: 'surgical-team', eyebrow: 'Healthcare incident reporting software',
    title: 'Incident reporting that staff actually use', seoTitle: 'Healthcare incident reporting software | SafeTrack Hospital',
    seoDesc: 'Healthcare incident reporting software for hospitals and clinics: report incidents and near misses in a minute, triage, investigate with contributing factors and five whys, track actions and duty of candour.',
    lead: 'Any member of staff reports an incident or a near miss in about a minute, from a desktop or a phone. The quality team triages it, investigates, tracks the actions and can only close it when the work is really done.',
    features: [
      ['Report in a minute', 'Type of event, who was affected, harm, place and what happened. Near misses are recorded as no harm, so they are easy to report and count.'],
      ['Staff see their own reports', 'Reporters follow the status of what they reported. Only the quality officer, medical director and administrator see every incident.'],
      ['Triage on time', `New reports are flagged when they wait more than 2 days for triage, and serious harm alerts the quality team straight away.`],
      ['Investigation built in', 'Investigation level, investigator, contributing factors from a fixed list, five whys, root cause and lessons to share.'],
      ['Actions that get done', 'Each action has an owner and a due date. Late actions are flagged, and an incident cannot close while any action is open.'],
      ['Duty of candour', 'Moderate harm or worse to a patient asks for the record that the patient or family was told and given an apology, before the incident can close.'],
    ],
    steps: [['Report', 'Anyone reports from the Incident reporting page.'], ['Triage', 'The quality team confirms the harm and chooses how deep to investigate.'], ['Investigate and act', 'Contributing factors, root cause and actions with owners and dates.'], ['Close and learn', 'Closed only with the root cause, finished actions and candour where needed. Trends show on the dashboard.']],
    faq: [
      ['What is a near miss?', 'Something that could have caused harm but was caught in time. Recording near misses shows risks before anyone is hurt; SafeTrack records them as no harm.'],
      ['Who can see an incident report?', 'The person who reported it, and the quality officer, medical director and hospital administrator. Other staff do not see each other\'s reports.'],
      ['Can an incident be closed without an investigation?', 'Only if the reviewer records that no investigation is needed. Otherwise the root cause is required, every action must be done, and duty of candour must be recorded for moderate harm or worse to a patient.'],
      ['Are incident reports encrypted?', 'Yes. Like all hospital records, the report content is encrypted in the database and every view is written to the audit log.'],
      ['Can staff report anonymously?', 'Incident reports carry the reporter\'s name so the team can ask questions. For concerns staff want to raise without their name, use the separate speak-up page.'],
    ],
  },
  'hospital-asset-management': {
    shot: ['inventory', 1166, 788, 'Inventory with stock value, low stock and expiring batches, and items with Move buttons'], 
    nav: 'Assets and inventory', img: 'hospital-lobby', eyebrow: 'Hospital asset and inventory management',
    title: 'Know what you own and what is on the shelf', seoTitle: 'Hospital asset management and inventory software | SafeTrack Hospital',
    seoDesc: 'Hospital asset management and inventory software: an asset register with book value and warranties, stock by batch and expiry, reorder lists, and every stock change on record.',
    lead: 'One register for the hospital\'s assets, and stock control for consumables, PPE and medicines by batch and expiry date. Stock changes only through recorded moves, so the balance always has a history.',
    features: [
      ['Asset register', 'IT, furniture, vehicles, building plant, kitchen and laundry equipment with tags, custodians, locations and serial numbers.'],
      ['Book value and warranties', 'Straight-line book value from cost, purchase date and expected life. Warranties ending in the next 60 days are flagged.'],
      ['Stock by batch and expiry', 'Receive stock with its batch and expiry date. Issues take the earliest expiry first and never expired stock.'],
      ['Reorder list', 'Items at or below their reorder level, with the quantity to order and the supplier.'],
      ['Every change on record', 'Receive, issue, count, dispose and return. Moves cannot be edited or deleted, and each one shows the balance before and after.'],
      ['Medicines kept separate', 'Only pharmacists and hospital management add or move medicines. Other staff manage ward consumables and PPE.'],
    ],
    steps: [['Add items', 'Items with unit, reorder level, cost and supplier; switch on expiry tracking where it matters.'], ['Receive stock', 'Record deliveries with batch and expiry.'], ['Issue and count', 'Issue to wards, count shelves, dispose of expired stock.'], ['Reorder', 'The reorder list and expiry list show what to do next.']],
    faq: [
      ['Can the stock quantity be typed in directly?', 'No. Quantity changes only through a recorded move (or a stock count, which records the difference). This keeps an honest history of every unit.'],
      ['What happens to expired stock?', 'It is never issued. It shows on the expiry list and is removed with a dispose move, expired batches first.'],
      ['Does it work out stock value?', 'Yes: quantity times unit cost per item, the total value in stock, and the value issued to each department in the last 30 days.'],
      ['Are medical devices in the asset register?', 'Medical equipment has its own register with maintenance plans and work orders. The asset summary shows both registers side by side.'],
    ],
  },
  'medical-equipment-maintenance': {
    shot: ['equipment', 1166, 488, 'Equipment page with out-of-service warning, details and a printable QR tag'], 
    nav: 'Equipment maintenance', img: 'operating-room', eyebrow: 'Medical equipment management software',
    title: 'Every device maintained, calibrated and safe to use', seoTitle: 'Medical equipment management and maintenance software | SafeTrack Hospital',
    seoDesc: 'Medical equipment management software: maintenance and calibration plans, work orders, QR tags for fault reporting, out-of-service control with safety checks, parts from stock, availability and repair times.',
    lead: 'Plan preventive maintenance, calibration and electrical safety tests for every device. Staff scan a QR tag to report a fault, and a device taken out of service only goes back into use after a passed safety check.',
    features: [
      ['Maintenance plans', 'Preventive maintenance, calibration, electrical safety tests, inspections and software updates, each with its interval and next due date.'],
      ['Work orders from plans', 'Plans due in the next 14 days become work orders in one click, without duplicates. Overdue plans come out as high priority.'],
      ['QR tags on devices', 'Print a tag for each device. Staff scan it, sign in and report a fault for that exact device.'],
      ['Out of service means out of service', 'A fault can take a device out of service at once. It returns to service only when the job is completed with a passed safety check.'],
      ['Parts from stock', 'Parts used on a job are taken from inventory when it is completed, so the parts cost and the stock are both right.'],
      ['Availability and repair times', 'Per device and for the hospital: availability, failures, mean hours to repair, costs and planned maintenance done on time.'],
    ],
    steps: [['Register devices', 'Medical equipment with tag, risk class, location and service details.'], ['Plan the work', 'Add maintenance and calibration plans with intervals.'], ['Do the jobs', 'Work orders for planned work and faults, with parts and safety checks.'], ['Track the results', 'Next due dates move on automatically; KPIs update with every job.']],
    faq: [
      ['Who can report a fault?', 'Any member of staff, from the maintenance page or by scanning the device\'s QR tag. The engineering team then assigns and completes the job.'],
      ['Does the QR tag expose any data?', 'No. The tag opens the device page in SafeTrack Hospital, which needs a staff sign-in with two-factor verification.'],
      ['How is calibration tracked?', 'Calibration is a plan type. Completing a calibration job moves the device\'s calibration due date on by the plan interval.'],
      ['What counts as downtime?', 'The time between the fault report and completion for jobs where the device was taken out of service. Availability over 12 months is worked out from it.'],
    ],
  },
  'medication-safety': {
    shot: ['mar', 1166, 728, 'Medication administration record with given, refused, late and awaiting-check doses, and the allergy banner'], 
    nav: 'Medication safety', img: 'consultation', eyebrow: 'Medication safety software for hospitals',
    title: 'Safer prescribing and every dose on record', seoTitle: 'Medication safety and eMAR software for hospitals | SafeTrack Hospital',
    seoDesc: 'Hospital medication safety software: allergy checks when prescribing (including related drug classes), pharmacist verification, a medication administration record (eMAR), second checks for high-alert doses and late-dose alerts.',
    lead: 'Every prescription is checked against the patient\'s allergies before it is saved. Nurses record each dose on the medication administration record, high-alert doses need a second clinician, and late doses are flagged on the ward round.',
    features: [
      ['Allergy check when prescribing', 'The medicine is checked against every recorded allergy. The same medicine or the same drug class is stopped unless the prescriber records why it must still be given.'],
      ['Related drug classes', 'Cautions for related classes, such as a cephalosporin for a patient with a penicillin allergy, and for a second active medicine of the same class.'],
      ['Pharmacist verification', 'Pharmacists verify each prescription. A change to the medicine, dose, route or times clears the verification, and pharmacists are told about every allergy override.'],
      ['Medication administration record', 'Each dose is recorded as given, refused, held, missed or not available, with the time, the dose and a reason when it was not given.'],
      ['Second check for high-alert medicines', 'A high-alert dose counts as given only when another nurse or doctor confirms it in their own sign-in.'],
      ['Ward round and late doses', 'One list of doses due, late and waiting for a check across the wards. A dose over an hour late alerts the nurses once.'],
    ],
    steps: [['Prescribe', 'The allergy check runs as the prescription is saved.'], ['Verify', 'The pharmacist reviews and verifies it.'], ['Give and record', 'Nurses record each dose on the round; high-alert doses get a second check.'], ['Review', 'On-time rates, missed doses and overrides by ward in the medication safety report.']],
    faq: [
      ['Which allergies are checked?', 'Both the allergies recorded at admission and the active allergy entries on the chart, against the medicine name and a built-in table of drug classes.'],
      ['Can a doctor still prescribe a medicine the patient is allergic to?', 'Yes, when it is clinically needed, but only with a written reason. The reason, the person and the time are recorded and the pharmacists are told.'],
      ['Does it replace the pharmacist?', 'No. The checks support clinical judgement and pharmacist review; they do not replace them. Pharmacists verify every prescription.'],
      ['How are dose times set?', 'From the frequency (for example BD, TDS, QDS or every 8 hours) or set by the prescriber. As-needed medicines have a maximum number of doses in 24 hours.'],
      ['Can a dose record be changed?', 'Dose records are not edited. A wrong entry is marked as entered in error with a reason and stays in the history, and the dose is recorded again.'],
    ],
  },
  'staff-speak-up': {
    shot: ['speakup', 780, 1010, 'Public speak-up page where staff raise a concern and can stay anonymous'], 
    nav: 'Staff speak-up', img: 'consultation', eyebrow: 'Staff voice and anonymous reporting',
    title: 'A safe way for staff to speak up', seoTitle: 'Staff speak-up and anonymous reporting for hospitals | SafeTrack Hospital',
    seoDesc: 'Staff speak-up software for hospitals: anonymous or named concerns from a QR poster, two-way follow-up with a case number and secret key, read only by named guardians.',
    lead: 'Put up a QR poster. Anyone working at the hospital can raise a concern about patient safety, staffing, bullying, discrimination or misconduct, with or without their name, and talk to a guardian without being identified.',
    features: [
      ['Anonymous or named', 'The reporter chooses. An anonymous concern carries no name, and the page does not use the staff sign-in.'],
      ['Two-way follow-up', 'The reporter gets a case number and a secret key, reads the guardian\'s replies and writes back, still anonymous.'],
      ['Named guardians only', 'The administrator chooses up to 10 guardians. Only they read concerns; not even the administrator unless chosen.'],
      ['Acknowledge on time', 'Concerns not acknowledged within 2 days are flagged. Guardians are told of each new concern and reply, without the content in the e-mail.'],
      ['Internal notes', 'Guardians keep internal notes that the reporter never sees, and change the status as the case moves on.'],
      ['From concern to incident', 'A guardian can record a concern as an incident for the quality team, without copying the reporter\'s identity.'],
    ],
    steps: [['Switch it on', 'Choose guardians and print the poster with its QR code.'], ['Staff raise concerns', 'From any phone, with or without their name.'], ['Guardians respond', 'Acknowledge, investigate and reply on the case.'], ['Follow up', 'The reporter checks the case with the number and key.']],
    faq: [
      ['Is the reporter\'s IP address stored?', 'No. The network address is not stored with the concern. Rate limits use a keyed hash, so the address itself is not kept.'],
      ['Can the hospital find out who raised an anonymous concern?', 'Not from SafeTrack Hospital: no name, sign-in or address is stored with an anonymous concern. What the reporter writes could still identify them, so the page reminds them of that.'],
      ['What if the secret key is lost?', 'It cannot be shown again, because it is not stored in readable form. The reporter can raise a new concern and mention the old case number.'],
      ['What if the link gets shared outside the hospital?', 'The administrator can make a new link at any time; the old link and old posters stop working at once.'],
    ],
  },
};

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

// Public pages: landing, features, security. Only what the product really does; no certification claims.
import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button, Col, Collapse, Row, Typography } from 'antd';
import { AuditOutlined, LockOutlined, MedicineBoxOutlined, SafetyCertificateOutlined, TeamOutlined, AlertOutlined, ExperimentOutlined, BarChartOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;
const useTitle = (t, d) => useEffect(() => {
  document.title = t;
  const m = document.querySelector('meta[name="description"]');
  if (m && d) m.setAttribute('content', d);
}, [t, d]);

const Nav = () => (
  <header className="pub-nav">
    <Link to="/" className="auth-brand"><span className="logo-mark">+</span> SafeTrack Hospital</Link>
    <nav><Link to="/features">Features</Link><Link to="/security">Security</Link><Link to="/login">Sign in</Link><Link to="/signup"><Button type="primary">Start free trial</Button></Link></nav>
  </header>
);
const Foot = () => (
  <footer className="pub-foot">
    <span>SafeTrack Hospital is part of <a href="https://www.safetrackproglobal.com" rel="noopener">SafeTrack Pro Global</a>.</span>
    <span><a href="https://www.safetrackproglobal.com/privacy">Privacy</a> · <a href="https://www.safetrackproglobal.com/terms">Terms</a> · <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a></span>
  </footer>
);

const FEATURES = [
  { icon: <MedicineBoxOutlined />, t: 'Patient records', d: 'Admission, clinical notes, vital signs, lab results, imaging, medications, history and allergies, with version history on every change.' },
  { icon: <AlertOutlined />, t: 'NEWS2 early warning', d: 'Vital signs are scored on NEWS2 when every parameter is recorded. A score of 5 or more alerts the doctors. It supports clinical judgement.' },
  { icon: <SafetyCertificateOutlined />, t: 'Patient safety', d: 'Adverse events closed only with a root cause and actions, infection control protocols, disease surveillance, risk assessments and emergency plans.' },
  { icon: <BarChartOutlined />, t: 'Quality', d: 'Quality indicators, patient safety goals, accreditations, a compliance register with a score, patient feedback and generated reports.' },
  { icon: <TeamOutlined />, t: 'Staff and roles', d: 'Invite staff by e-mail with one of 11 roles. Each role sees what it needs: reception cannot read clinical notes, only lab staff enter results.' },
  { icon: <ExperimentOutlined />, t: 'Operations', d: 'Beds and occupancy, departments, medical equipment with maintenance and calibration dates, waste by stream and staff competencies.' },
];

export function Landing() {
  useTitle('SafeTrack Hospital | Hospital management with patient safety built in', 'Hospital management software: patient records, NEWS2 early warning, adverse events, infection control, beds and two-factor sign-in for every user.');
  return (
    <div className="pub">
      <Nav />
      <section className="hero">
        <Title>Hospital management with patient safety built in</Title>
        <Paragraph className="lead">Patient records, early warning scores, adverse events, infection control and beds in one system, with two-factor sign-in for every user and an audit log of every record that is opened.</Paragraph>
        <div className="hero-cta"><Link to="/signup"><Button type="primary" size="large">Create a hospital account</Button></Link><Link to="/features"><Button size="large">See what is included</Button></Link></div>
      </section>
      <section className="pub-section">
        <Title level={2}>What is included</Title>
        <Row gutter={[24, 24]}>{FEATURES.map((f) => <Col xs={24} md={12} lg={8} key={f.t}><div className="feat"><div className="feat-icon">{f.icon}</div><Title level={4}>{f.t}</Title><Paragraph>{f.d}</Paragraph></div></Col>)}</Row>
      </section>
      <section className="pub-section alt">
        <Title level={2}>Built to protect patient data</Title>
        <Row gutter={[24, 24]}>
          <Col xs={24} md={8}><LockOutlined className="big-icon" /><Title level={4}>Two-factor for everyone</Title><Paragraph>No one opens a patient record with a password alone. Sessions end after 15 minutes without activity.</Paragraph></Col>
          <Col xs={24} md={8}><AuditOutlined className="big-icon" /><Title level={4}>Every view recorded</Title><Paragraph>Who opened which record, when and from where. The log is chained so a changed or removed entry shows.</Paragraph></Col>
          <Col xs={24} md={8}><SafetyCertificateOutlined className="big-icon" /><Title level={4}>Encrypted records</Title><Paragraph>Clinical record content is encrypted in the database. Hospital accounts are separate from any other SafeTrack account.</Paragraph></Col>
        </Row>
        <Link to="/security">How security works</Link>
      </section>
      <section className="pub-section">
        <Title level={2}>Getting started</Title>
        <ol className="steps"><li>Create the hospital account and confirm your e-mail.</li><li>Sign in and set up two-factor sign-in with an authenticator app.</li><li>Add departments and beds, then invite doctors, nurses and other staff.</li></ol>
        <Title level={2}>Questions</Title>
        <Collapse items={[
          { key: 1, label: 'Who is it for?', children: 'Hospitals, clinics and diagnostic centres that want patient records and patient safety work in one place.' },
          { key: 2, label: 'Do staff need their own accounts?', children: 'Yes. Each person has an account with a role, joins by an invite from the administrator and sets up two-factor sign-in.' },
          { key: 3, label: 'Is the software certified?', children: 'No certification is claimed. The controls follow the HIPAA Security Rule and ISO/IEC 27001 practices; your hospital remains responsible for its own compliance.' },
          { key: 4, label: 'Does it make clinical decisions?', children: 'No. NEWS2 scores and optional AI features support qualified staff; they do not replace clinical judgement.' },
        ]} />
      </section>
      <Foot />
    </div>
  );
}

export function Features() {
  useTitle('Features | SafeTrack Hospital', 'Patient records, NEWS2, adverse events, infection control, quality indicators, beds, equipment, staff roles and reports.');
  const more = ['Clinical notes, labs, imaging and medications with history', 'Records entered in error stay in the history with the reason', 'Compliance register with a score per standard', 'Security incident log with a breach check when patient data is involved', 'Clinical protocols with review dates', 'Clinical trials with ethics approval details', 'Notifications by role', 'Reports made from the records: patient safety, quality, compliance, occupancy and more', 'System health with measured figures only'];
  return (
    <div className="pub"><Nav />
      <section className="pub-section"><Title>Features</Title>
        <Row gutter={[24, 24]}>{FEATURES.map((f) => <Col xs={24} md={12} key={f.t}><div className="feat"><div className="feat-icon">{f.icon}</div><Title level={4}>{f.t}</Title><Paragraph>{f.d}</Paragraph></div></Col>)}</Row>
        <Title level={3}>Also included</Title><ul>{more.map((m) => <li key={m}>{m}</li>)}</ul>
        <Link to="/signup"><Button type="primary">Create a hospital account</Button></Link>
      </section><Foot /></div>
  );
}

export function SecurityPublic() {
  useTitle('Security | SafeTrack Hospital', 'Two-factor sign-in for every user, 15-minute idle sign-out, encrypted clinical records, role-based access and a tamper-evident audit log.');
  const items = [
    ['Separate hospital accounts', 'Hospital accounts cannot be used on any other SafeTrack site, and other SafeTrack accounts cannot open patient data, including platform administrators.'],
    ['Two-factor sign-in', 'Required for every user with an authenticator app. One-time recovery codes; a code cannot be used twice.'],
    ['Sessions', 'Signed out after 15 minutes without activity and after 8 hours at most. A password change, role change or deactivation ends every session.'],
    ['Passwords', 'At least 12 characters. Common passwords, simple sequences and your own name are refused. 5 wrong attempts lock the account for 15 minutes.'],
    ['Role-based access', '11 roles. Each sees and changes only what the role needs, and the server checks it on every request.'],
    ['Encryption', 'All traffic uses HTTPS. Clinical record content and two-factor secrets are encrypted in the database.'],
    ['Audit log', 'Every view and change of hospital data is recorded with the person, record, time and IP address. Entries are chained, so a changed or removed entry is detected, and the database refuses edits to the log.'],
    ['No silent deletion', 'Clinical records are marked entered in error with a reason instead of being deleted. Other deletions keep an encrypted copy.'],
    ['Standards', 'The controls follow the HIPAA Security Rule and ISO/IEC 27001 practices. No certification is claimed.'],
  ];
  return (
    <div className="pub"><Nav />
      <section className="pub-section"><Title>Security</Title>
        {items.map(([t, d]) => <div key={t} className="sec-item"><Title level={4}>{t}</Title><Paragraph>{d}</Paragraph></div>)}
        <Paragraph>Report a security concern to <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a>.</Paragraph>
      </section><Foot /></div>
  );
}

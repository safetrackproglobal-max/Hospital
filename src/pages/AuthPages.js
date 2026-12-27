// Account screens: sign-up, e-mail confirmation, sign-in with mandatory two-factor, invite acceptance, password reset.
import React, { useEffect, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import { Alert, Button, Card, Checkbox, Form, Input, Result, Select, Space, Steps, Typography, message } from 'antd';
import { LockOutlined, MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api, { err } from '../lib/api';
import { useSession } from '../lib/session';

const { Title, Paragraph, Text } = Typography;
const qs = (loc) => new URLSearchParams(loc.search);

const REASONS = {
  SESSION_IDLE: 'You were signed out after 15 minutes without activity.',
  SESSION_EXPIRED: 'Sessions last 8 hours. Sign in again.',
  SESSION_ENDED: 'You have been signed out (password, role or account change).',
  AUTH_REQUIRED: 'Sign in to continue.',
};

export const AuthCard = ({ title, children, wide }) => (
  <div className="auth-page">
    <Link to="/" className="auth-brand"><span className="logo-mark">+</span> SafeTrack Hospital</Link>
    <Card className="auth-card" style={{ maxWidth: wide ? 560 : 440 }}>
      <Title level={3} style={{ marginTop: 0 }}>{title}</Title>
      {children}
    </Card>
    <Text type="secondary" className="auth-foot">Two-factor sign-in is required for every account. <Link to="/security">How we protect patient data</Link></Text>
  </div>
);

const PASSWORD_RULES = [
  { required: true, message: 'Choose a password' },
  { min: 12, message: 'At least 12 characters' },
  { max: 128, message: '128 characters or fewer' },
];
const PasswordHelp = () => <Text type="secondary" style={{ fontSize: 12 }}>At least 12 characters. A short sentence you can remember works well. Common passwords and your name are refused.</Text>;

// ------------------------------------------------------------------ sign-up
export function Signup() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (v) => {
    setBusy(true); setError(null);
    try { await api.post('/hosp/auth/signup', { ...v, accept_terms: !!v.accept_terms }); setDone(true); } catch (e) { setError(err(e)); } finally { setBusy(false); }
  };
  if (done) {
    return <AuthCard title="Check your e-mail"><Result status="success" icon={<MailOutlined />} title="Confirm your e-mail address"
      subTitle="We sent a link to confirm your address. After that, sign in and set up two-factor sign-in." extra={<Link to="/login"><Button type="primary">Go to sign in</Button></Link>} /></AuthCard>;
  }
  return (
    <AuthCard title="Create your hospital account" wide>
      <Paragraph type="secondary">For the hospital administrator. You will invite doctors, nurses and other staff after you sign in.</Paragraph>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Form layout="vertical" onFinish={submit} requiredMark={false}>
        <Form.Item name="organisation" label="Hospital or clinic name" rules={[{ required: true, message: 'Give the hospital name' }]}><Input maxLength={200} autoComplete="organization" /></Form.Item>
        <Space.Compact block>
          <Form.Item name="country" label="Country" style={{ width: '50%' }} rules={[{ required: true, message: 'Country' }]}><Input maxLength={80} autoComplete="country-name" /></Form.Item>
          <Form.Item name="city" label="City" style={{ width: '50%' }}><Input maxLength={128} /></Form.Item>
        </Space.Compact>
        <Form.Item name="hospital_type" label="Type">
          <Select allowClear options={['General hospital', 'Specialist hospital', 'Teaching hospital', 'Clinic', 'Diagnostic centre', 'Other'].map((x) => ({ value: x, label: x }))} />
        </Form.Item>
        <Form.Item name="name" label="Your full name" rules={[{ required: true, message: 'Your name' }]}><Input maxLength={160} autoComplete="name" /></Form.Item>
        <Form.Item name="email" label="Work e-mail" rules={[{ required: true, type: 'email', message: 'A valid e-mail' }]}><Input maxLength={128} autoComplete="email" /></Form.Item>
        <Form.Item name="password" label="Password" rules={PASSWORD_RULES} extra={<PasswordHelp />}><Input.Password maxLength={128} autoComplete="new-password" /></Form.Item>
        <Form.Item name="accept_terms" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('Accept to continue'))) }]}>
          <Checkbox>I accept the <a href="https://www.safetrackproglobal.com/terms" target="_blank" rel="noreferrer">terms</a> and the <a href="https://www.safetrackproglobal.com/privacy" target="_blank" rel="noreferrer">privacy policy</a>, and I am authorised to create this account for the hospital.</Checkbox>
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={busy}>Create account</Button>
      </Form>
      <Paragraph style={{ marginTop: 16, marginBottom: 0 }}>Already have an account? <Link to="/login">Sign in</Link></Paragraph>
    </AuthCard>
  );
}

// ------------------------------------------------------------------ e-mail confirmation
export function VerifyEmail() {
  const loc = useLocation();
  const [state, setState] = useState({ busy: true });
  useEffect(() => {
    const token = qs(loc).get('token');
    api.post('/hosp/auth/verify-email', { token }).then((r) => setState({ ok: r.data.message })).catch((e) => setState({ error: err(e) }));
  }, [loc]);
  return (
    <AuthCard title="Confirm e-mail">
      {state.busy && <Paragraph>Checking the link...</Paragraph>}
      {state.ok && <Result status="success" title="E-mail confirmed" subTitle={state.ok} extra={<Link to="/login"><Button type="primary">Sign in</Button></Link>} />}
      {state.error && <Result status="warning" title="Link not valid" subTitle={state.error} extra={<Link to="/login"><Button>Sign in to get a new link</Button></Link>} />}
    </AuthCard>
  );
}

// ------------------------------------------------------------------ sign-in + two-factor
export function Login() {
  const loc = useLocation();
  const history = useHistory();
  const { signIn } = useSession();
  const [step, setStep] = useState('password');     // password | setup | codes | mfa
  const [ticket, setTicket] = useState(null);
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [pending, setPending] = useState(null);       // token + me, shown after the recovery codes
  const [useRecovery, setUseRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [needsVerify, setNeedsVerify] = useState(null);
  const reason = REASONS[qs(loc).get('reason')];
  const next = qs(loc).get('next');
  const finish = (token, me) => { signIn(token, me); history.replace(next && next.startsWith('/app') ? next : '/app'); };

  const password = async (v) => {
    setBusy(true); setError(null); setNeedsVerify(null);
    try {
      const r = await api.post('/hosp/auth/login', v);
      if (r.data.stage === 'done' && r.data.token) { finish(r.data.token, r.data.me); return; }
      setTicket(r.data.ticket);
      if (r.data.stage === 'mfa_setup') {
        const s = await api.post('/hosp/auth/mfa/setup', { ticket: r.data.ticket });
        setSetup(s.data); setStep('setup');
      } else setStep('mfa');
    } catch (e) {
      setError(err(e));
      if (e?.response?.data?.code === 'VERIFY_EMAIL') setNeedsVerify(v.email);
    } finally { setBusy(false); }
  };
  const enable = async (v) => {
    setBusy(true); setError(null);
    try { const r = await api.post('/hosp/auth/mfa/enable', { ticket, code: v.code }); setCodes(r.data.recovery_codes); setPending(r.data); setStep('codes'); } catch (e) { setError(err(e)); } finally { setBusy(false); }
  };
  const verify = async (v) => {
    setBusy(true); setError(null);
    try {
      const r = await api.post('/hosp/auth/mfa/verify', useRecovery ? { ticket, recovery_code: v.code } : { ticket, code: v.code });
      if (r.data.recovery_codes_left !== undefined && r.data.recovery_codes_left <= 2) message.warning(`Only ${r.data.recovery_codes_left} recovery codes left. Make new ones in Security.`, 8);
      finish(r.data.token, r.data.me);
    } catch (e) { setError(err(e)); if (e?.response?.data?.code === 'TICKET') setStep('password'); } finally { setBusy(false); }
  };
  const resend = async () => { try { await api.post('/hosp/auth/resend-verification', { email: needsVerify }); message.success('If the address needs confirming, a new link is on its way.'); } catch (e) { message.error(err(e)); } };

  return (
    <AuthCard title="Sign in" wide={step === 'setup' || step === 'codes'}>
      {reason && step === 'password' && <Alert type="info" showIcon message={reason} style={{ marginBottom: 12 }} />}
      {step !== 'password' && <Steps size="small" current={step === 'codes' ? 2 : 1} style={{ marginBottom: 16 }}
        items={[{ title: 'Password' }, { title: 'Two-factor' }, ...(step === 'setup' || step === 'codes' ? [{ title: 'Recovery codes' }] : [])]} />}
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} action={needsVerify ? <Button size="small" onClick={resend}>Send link again</Button> : null} />}

      {step === 'password' && (
        <Form layout="vertical" onFinish={password} requiredMark={false}>
          <Form.Item name="email" label="E-mail" rules={[{ required: true, type: 'email', message: 'Your e-mail' }]}><Input prefix={<MailOutlined />} autoComplete="username" autoFocus /></Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Your password' }]}><Input.Password prefix={<LockOutlined />} autoComplete="current-password" /></Form.Item>
          <Button type="primary" htmlType="submit" block loading={busy}>Continue</Button>
          <Paragraph style={{ marginTop: 12, marginBottom: 0 }}><Link to="/forgot-password">Forgot password?</Link> · <Link to="/signup">Create a hospital account</Link></Paragraph>
        </Form>
      )}

      {step === 'setup' && setup && (
        <div>
          <Paragraph><SafetyCertificateOutlined /> Two-factor sign-in is required. Scan the code with an authenticator app (Google Authenticator, Microsoft Authenticator, Authy or similar), then enter the 6-digit code.</Paragraph>
          {setup.qr && <div style={{ textAlign: 'center' }}><img src={setup.qr} alt="Two-factor set-up QR code" width={200} height={200} /></div>}
          <Paragraph style={{ textAlign: 'center' }}><Text type="secondary">Or type this key: </Text><Text code copyable>{setup.secret}</Text></Paragraph>
          <Form layout="vertical" onFinish={enable} requiredMark={false}>
            <Form.Item name="code" label="6-digit code" rules={[{ required: true, pattern: /^\d{6}$/, message: 'The 6 digits from the app' }]}>
              <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={busy}>Turn on two-factor sign-in</Button>
          </Form>
        </div>
      )}

      {step === 'codes' && codes && (
        <div>
          <Alert type="warning" showIcon message="Save your recovery codes now" description="Each code works once if you lose your phone. They will not be shown again." style={{ marginBottom: 12 }} />
          <div className="codes">{codes.map((c) => <code key={c}>{c}</code>)}</div>
          <Space style={{ marginTop: 12 }} wrap>
            <Button onClick={() => { navigator.clipboard?.writeText(codes.join('\n')); message.success('Copied'); }}>Copy</Button>
            <Button onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([codes.join('\n')], { type: 'text/plain' })); a.download = 'safetrack-hospital-recovery-codes.txt'; a.click(); }}>Download</Button>
            <Button type="primary" onClick={() => finish(pending.token, pending.me)}>I have saved them, continue</Button>
          </Space>
        </div>
      )}

      {step === 'mfa' && (
        <Form layout="vertical" onFinish={verify} requiredMark={false} key={useRecovery ? 'r' : 'c'}>
          <Form.Item name="code" label={useRecovery ? 'Recovery code' : '6-digit code from your authenticator app'}
            rules={[{ required: true, message: 'Enter the code' }, ...(useRecovery ? [] : [{ pattern: /^\d{6}$/, message: '6 digits' }])]}>
            <Input inputMode={useRecovery ? 'text' : 'numeric'} autoComplete="one-time-code" maxLength={useRecovery ? 11 : 6} autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={busy}>Sign in</Button>
          <Button type="link" block onClick={() => { setUseRecovery(!useRecovery); setError(null); }}>{useRecovery ? 'Use the authenticator app' : 'Lost your phone? Use a recovery code'}</Button>
        </Form>
      )}
    </AuthCard>
  );
}

// ------------------------------------------------------------------ invite
export function AcceptInvite() {
  const loc = useLocation();
  const token = qs(loc).get('token');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.post('/hosp/invites/check', { token }).then((r) => setInfo(r.data.data)).catch((e) => setError(err(e))); }, [token]);
  const submit = async (v) => {
    setBusy(true); setError(null);
    try { await api.post('/hosp/invites/accept', { token, name: v.name, password: v.password, accept_terms: !!v.accept_terms }); setDone(true); } catch (e) { setError(err(e)); } finally { setBusy(false); }
  };
  if (done) return <AuthCard title="Account created"><Result status="success" title="Welcome" subTitle="Sign in to set up two-factor sign-in." extra={<Link to="/login"><Button type="primary">Sign in</Button></Link>} /></AuthCard>;
  return (
    <AuthCard title="Join your hospital">
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      {info && (
        <>
          <Paragraph>You are invited to <b>{info.hospital}</b> as <b>{info.role_name}</b> with <Text code>{info.email}</Text>.</Paragraph>
          <Form layout="vertical" onFinish={submit} requiredMark={false} initialValues={{ name: info.name }}>
            <Form.Item name="name" label="Your full name" rules={[{ required: true, message: 'Your name' }]}><Input maxLength={160} autoComplete="name" /></Form.Item>
            <Form.Item name="password" label="Password" rules={PASSWORD_RULES} extra={<PasswordHelp />}><Input.Password maxLength={128} autoComplete="new-password" /></Form.Item>
            <Form.Item name="accept_terms" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('Accept to continue'))) }]}>
              <Checkbox>I accept the <a href="https://www.safetrackproglobal.com/terms" target="_blank" rel="noreferrer">terms</a> and the <a href="https://www.safetrackproglobal.com/privacy" target="_blank" rel="noreferrer">privacy policy</a>.</Checkbox>
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={busy}>Create my account</Button>
          </Form>
        </>
      )}
    </AuthCard>
  );
}

// ------------------------------------------------------------------ password reset
export function ForgotPassword() {
  const [done, setDone] = useState(null);
  const submit = async (v) => { try { const r = await api.post('/hosp/auth/password/forgot', v); setDone(r.data.message); } catch (e) { message.error(err(e)); } };
  return (
    <AuthCard title="Reset password">
      {done ? <Alert type="success" showIcon message={done} /> : (
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item name="email" label="E-mail" rules={[{ required: true, type: 'email', message: 'Your e-mail' }]}><Input autoComplete="email" /></Form.Item>
          <Button type="primary" htmlType="submit" block>Send reset link</Button>
        </Form>
      )}
      <Paragraph style={{ marginTop: 12, marginBottom: 0 }}><Link to="/login">Back to sign in</Link></Paragraph>
    </AuthCard>
  );
}

export function ResetPassword() {
  const loc = useLocation();
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);
  const submit = async (v) => {
    setError(null);
    try { const r = await api.post('/hosp/auth/password/reset', { token: qs(loc).get('token'), password: v.password }); setDone(r.data.message); } catch (e) { setError(err(e)); }
  };
  return (
    <AuthCard title="Choose a new password">
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      {done ? <Result status="success" title="Password changed" subTitle={done} extra={<Link to="/login"><Button type="primary">Sign in</Button></Link>} /> : (
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item name="password" label="New password" rules={PASSWORD_RULES} extra={<PasswordHelp />}><Input.Password autoComplete="new-password" /></Form.Item>
          <Button type="primary" htmlType="submit" block>Save new password</Button>
        </Form>
      )}
    </AuthCard>
  );
}

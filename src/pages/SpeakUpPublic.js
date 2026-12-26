// Public speak-up page (/speak-up/:token): raise a concern with or without your name, then follow up with a case number
// and secret key. It never sends the sign-in token, so a signed-in browser stays anonymous too.
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Card, Form, Input, Result, Select, Space, Switch, Tabs, Typography } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';
import { API_URL } from '../lib/api';

const { Title, Paragraph, Text } = Typography;
const pub = axios.create({ baseURL: API_URL, timeout: 20000, headers: { 'Content-Type': 'application/json' } });   // no Authorization header, ever
const perr = (e) => e?.response?.data?.error || 'Something went wrong. Try again.';

export default function SpeakUpPublic() {
  const { token } = useParams();
  const [info, setInfo] = useState(undefined);
  useEffect(() => {
    document.title = 'Speak up | SafeTrack Hospital';
    let m = document.querySelector('meta[name="robots"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'robots'); document.head.appendChild(m); }
    m.setAttribute('content', 'noindex, nofollow');
    pub.get(`/hosp/public/speak-up/${encodeURIComponent(token)}`).then((r) => setInfo(r.data.data)).catch(() => setInfo(null));
    return () => m.setAttribute('content', 'index, follow');
  }, [token]);
  return (
    <div className="speak-page">
      <div className="speak-top"><Link to="/" className="auth-brand"><span className="logo-mark">+</span> SafeTrack Hospital</Link></div>
      <Card className="speak-card">
        {info === undefined ? <Card loading bordered={false} /> : info === null ? (
          <Result status="404" title="This page is not available" subTitle="The link may have changed. Ask your hospital for the current speak-up poster." />
        ) : (
          <>
            <Title level={3} style={{ marginTop: 0 }}>Speak up at {info.hospital}</Title>
            <Paragraph>Raise anything that worries you at work: patient safety, staffing, bullying, discrimination, misconduct or something else. Only the hospital's speak-up guardians read it.</Paragraph>
            {info.intro && <Alert type="info" showIcon message={info.intro} style={{ marginBottom: 12 }} />}
            <Tabs items={[{ key: 'new', label: 'Raise a concern', children: <NewConcern token={token} categories={info.categories} /> },
              { key: 'follow', label: 'Follow up', children: <FollowUp token={token} /> }]} />
          </>
        )}
      </Card>
      <Paragraph type="secondary" className="speak-foot"><LockOutlined /> This page does not use your sign-in. Your network address is not stored with your concern. Do not put patient names in it; use a bed or record number if needed.</Paragraph>
    </div>
  );
}

function NewConcern({ token, categories }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [e, setE] = useState(null);
  const anonymous = Form.useWatch('anonymous', form);
  const submit = async (v) => {
    setBusy(true); setE(null);
    try { const r = await pub.post(`/hosp/public/speak-up/${encodeURIComponent(token)}`, v); setDone(r.data.data); } catch (x) { setE(perr(x)); } finally { setBusy(false); }
  };
  if (done) {
    return (
      <Result status="success" title="Thank you for speaking up" subTitle="Save these two details now. They are the only way to follow up, and we cannot show them again."
        extra={<div className="speak-keys"><div><Text type="secondary">Case number</Text><div className="speak-key">{done.code}</div></div>
          <div><Text type="secondary">Secret key</Text><div className="speak-key">{done.key}</div></div>
          <Paragraph type="secondary" style={{ marginTop: 8 }}>Use them on the Follow up tab to read replies from the guardian and write back.</Paragraph></div>} />
    );
  }
  return (
    <Form form={form} layout="vertical" onFinish={submit} initialValues={{ anonymous: true, patient_safety: false }} requiredMark="optional">
      {e && <Alert type="error" showIcon message={e} style={{ marginBottom: 12 }} />}
      <Form.Item name="category" label="What is it about?" rules={[{ required: true, message: 'Choose one' }]}><Select options={categories.map((c) => ({ value: c, label: c }))} /></Form.Item>
      <Form.Item name="description" label="Your concern" rules={[{ required: true, message: 'Tell us what worries you' }, { min: 20, message: 'Write at least 20 characters' }]}
        extra="What happened or is happening, who is affected, and what you think should change."><Input.TextArea autoSize={{ minRows: 5, maxRows: 14 }} maxLength={8000} showCount /></Form.Item>
      <Space wrap style={{ width: '100%' }} className="speak-two">
        <Form.Item name="location" label="Where (ward, department)"><Input maxLength={160} /></Form.Item>
        <Form.Item name="when" label="When"><Input maxLength={80} placeholder="e.g. night shifts this week" /></Form.Item>
      </Space>
      <Form.Item name="patient_safety" label="Could patients be harmed?" valuePropName="checked"><Switch /></Form.Item>
      <Form.Item name="raised_before" label="Have you raised it before? With whom?"><Input maxLength={300} /></Form.Item>
      <Form.Item name="anonymous" label="Stay anonymous" valuePropName="checked" extra="If you stay anonymous, nobody can see who you are, including the guardian."><Switch /></Form.Item>
      {anonymous === false && (
        <Space wrap style={{ width: '100%' }} className="speak-two">
          <Form.Item name="name" label="Your name" rules={[{ required: true, message: 'Give your name or stay anonymous' }]}><Input maxLength={128} /></Form.Item>
          <Form.Item name="role" label="Your role"><Input maxLength={120} /></Form.Item>
          <Form.Item name="contact" label="Phone or e-mail (optional)"><Input maxLength={160} /></Form.Item>
        </Space>
      )}
      <Button type="primary" size="large" htmlType="submit" loading={busy}>Send to the guardian</Button>
    </Form>
  );
}

function FollowUp({ token }) {
  const [cred, setCred] = useState(null);
  const [c, setC] = useState(null);
  const [e, setE] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const open = async (v) => {
    setE(null); setBusy(true);
    try { const r = await pub.post(`/hosp/public/speak-up/${encodeURIComponent(token)}/case`, v); setC(r.data.data); setCred(v); } catch (x) { setE(perr(x)); } finally { setBusy(false); }
  };
  const send = async () => {
    setBusy(true);
    try { const r = await pub.post(`/hosp/public/speak-up/${encodeURIComponent(token)}/reply`, { ...cred, text }); setC({ ...c, messages: r.data.data.messages }); setText(''); } catch (x) { setE(perr(x)); } finally { setBusy(false); }
  };
  if (!c) {
    return (
      <Form layout="vertical" onFinish={open} style={{ maxWidth: 420 }}>
        {e && <Alert type="error" showIcon message={e} style={{ marginBottom: 12 }} />}
        <Form.Item name="code" label="Case number" rules={[{ required: true }]}><Input placeholder="SU-XXXXXXXX" autoComplete="off" /></Form.Item>
        <Form.Item name="key" label="Secret key" rules={[{ required: true }]}><Input.Password autoComplete="off" /></Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>Open my case</Button>
      </Form>
    );
  }
  return (
    <div>
      <Space wrap><Text strong>{c.code}</Text><Text>{c.category}</Text><Text type="secondary">Status: {c.status}</Text></Space>
      {e && <Alert type="error" showIcon message={e} style={{ margin: '12px 0' }} />}
      <div style={{ marginTop: 12 }}>
        {c.messages.length === 0 && <Paragraph type="secondary">No reply yet. The guardian aims to acknowledge every concern within 2 days.</Paragraph>}
        {c.messages.map((m) => <div key={m.id} className={`msg msg-${m.from}`}><div className="msg-head">{m.from === 'reporter' ? 'You' : 'Guardian'} · {dayjs(m.at).format('D MMM YYYY HH:mm')}</div><div className="msg-body">{m.text}</div></div>)}
      </div>
      {c.status !== 'Closed' && (
        <div style={{ marginTop: 12 }}>
          <Input.TextArea value={text} onChange={(x) => setText(x.target.value)} autoSize={{ minRows: 3 }} maxLength={4000} placeholder="Write to the guardian" />
          <Button type="primary" style={{ marginTop: 8 }} disabled={!text.trim()} loading={busy} onClick={send}>Send</Button>
        </div>
      )}
    </div>
  );
}

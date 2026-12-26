// Staff and invites, my security (sessions, password, recovery codes), audit log, reports, notifications, settings.
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, DatePicker, Descriptions, Form, Input, List, Modal, Popconfirm, Select, Space, Switch, Table, Tabs, Tag, Typography, message } from 'antd';
import api, { err, H, listOf } from '../lib/api';
import { ROLE, can, useSession } from '../lib/session';
import { show } from '../components/RecordList';

const { Text, Paragraph } = Typography;

// ------------------------------------------------------------------ staff + invites
export function StaffPage() {
  const { me } = useSession();
  const [staff, setStaff] = useState(null);
  const [roles, setRoles] = useState([]);
  const [invites, setInvites] = useState([]);
  const [form] = Form.useForm();
  const load = useCallback(() => {
    api.get('/hosp/staff').then((r) => { setStaff(r.data.data); setRoles(r.data.roles); }).catch((e) => message.error(err(e)));
    api.get('/hosp/invites').then((r) => setInvites(r.data.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  const invite = async (v) => { try { await api.post('/hosp/invites', v); message.success('Invite sent'); form.resetFields(); load(); } catch (e) { message.error(err(e)); } };
  const change = async (uid, body, ok) => { try { await api.put(`/hosp/staff/${uid}`, body); message.success(ok); load(); } catch (e) { message.error(err(e)); } };
  if (!can(me, ROLE.ADMIN)) return <Alert type="info" message="Only hospital administrators manage staff." />;
  const roleOpts = roles.map((r) => ({ value: r.key, label: r.name }));
  return (
    <Card title="Staff and invites">
      <Tabs items={[
        { key: 's', label: 'Staff', children: (
          <Table rowKey="id" loading={!staff} dataSource={staff || []} scroll={{ x: 'max-content' }} pagination={{ pageSize: 25, hideOnSinglePage: true }} columns={[
            { title: 'Name', dataIndex: 'name' }, { title: 'E-mail', dataIndex: 'email' },
            { title: 'Role', render: (_, r) => <Select size="small" value={r.role} options={roleOpts} style={{ width: 230 }} onChange={(v) => change(r.id, { role: v }, 'Role changed; they must sign in again')} disabled={!r.active} /> },
            { title: 'Two-factor', render: (_, r) => (r.mfa ? <Tag color="green">On</Tag> : <Tag color="orange">Not set up yet</Tag>) },
            { title: 'Last seen', dataIndex: 'last_seen', render: show },
            { title: '', render: (_, r) => (
              <Space>
                {r.active
                  ? <Popconfirm title="Switch this account off? They are signed out everywhere." onConfirm={() => change(r.id, { active: false }, 'Account switched off')}><Button size="small" danger disabled={r.id === me.id}>Switch off</Button></Popconfirm>
                  : <Button size="small" onClick={() => change(r.id, { active: true }, 'Account switched on')}>Switch on</Button>}
                {r.mfa && <Popconfirm title="Reset their two-factor? They set it up again at next sign-in." onConfirm={() => change(r.id, { reset_mfa: true }, 'Two-factor reset')}><Button size="small">Reset two-factor</Button></Popconfirm>}
              </Space>) },
          ]} />) },
        { key: 'i', label: `Invites (${invites.length})`, children: (
          <div>
            <Form form={form} layout="inline" onFinish={invite} style={{ marginBottom: 16, rowGap: 8 }}>
              <Form.Item name="email" rules={[{ required: true, type: 'email', message: 'Work e-mail' }]}><Input placeholder="Work e-mail" style={{ width: 240 }} /></Form.Item>
              <Form.Item name="name"><Input placeholder="Name (optional)" style={{ width: 200 }} /></Form.Item>
              <Form.Item name="role" rules={[{ required: true, message: 'Role' }]}><Select placeholder="Role" options={roleOpts} style={{ width: 230 }} /></Form.Item>
              <Button type="primary" htmlType="submit">Send invite</Button>
            </Form>
            <Table rowKey="id" dataSource={invites} pagination={false} columns={[
              { title: 'E-mail', dataIndex: 'email' }, { title: 'Role', dataIndex: 'role_name' }, { title: 'Expires', dataIndex: 'expires_at', render: show },
              { title: '', render: (_, r) => <Button size="small" danger onClick={() => api.delete(`/hosp/invites/${r.id}`).then(load).catch((e) => message.error(err(e)))}>Cancel</Button> }]} />
          </div>) },
      ]} />
    </Card>
  );
}

// ------------------------------------------------------------------ my security
export function SecurityPage() {
  const { me, signOut } = useSession();
  const [sessions, setSessions] = useState([]);
  const [codes, setCodes] = useState(null);
  const [pw] = Form.useForm();
  const [rc] = Form.useForm();
  const load = useCallback(() => { api.get('/hosp/sessions').then((r) => setSessions(r.data.data)).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);
  const changePw = async (v) => {
    try { await api.post('/hosp/auth/password/change', v); message.success('Password changed. Sign in again.'); signOut('SESSION_ENDED'); } catch (e) { message.error(err(e)); }
  };
  const newCodes = async (v) => { try { const r = await api.post('/hosp/auth/recovery-codes', v); setCodes(r.data.recovery_codes); rc.resetFields(); } catch (e) { message.error(err(e)); } };
  return (
    <Card title="My security">
      <Descriptions size="small" column={1} style={{ marginBottom: 16 }} items={[
        { key: 'e', label: 'Signed in as', children: `${me.email} (${me.role_name})` }, { key: 'm', label: 'Two-factor sign-in', children: <Tag color="green">On (required)</Tag> },
        { key: 'x', label: 'This session ends', children: `${show(me.session?.expires_at)} at the latest, or after 15 minutes without activity` },
      ]} />
      <Tabs items={[
        { key: 's', label: can(me, ROLE.ADMIN) ? 'Active sessions (hospital)' : 'My active sessions', children: (
          <Table rowKey="id" dataSource={sessions} pagination={false} scroll={{ x: 'max-content' }} columns={[
            { title: 'Person', dataIndex: 'user' }, { title: 'Started', dataIndex: 'started', render: show }, { title: 'Last activity', dataIndex: 'last_seen', render: show },
            { title: 'IP', dataIndex: 'ip' }, { title: 'Device', dataIndex: 'device', ellipsis: true },
            { title: '', render: (_, r) => (r.current ? <Tag>This session</Tag> : <Button size="small" danger onClick={() => api.post(`/hosp/sessions/${r.id}/revoke`).then(() => { message.success('Signed out'); load(); }).catch((e) => message.error(err(e)))}>Sign out</Button>) }]} />) },
        { key: 'p', label: 'Change password', children: (
          <Form form={pw} layout="vertical" onFinish={changePw} style={{ maxWidth: 420 }}>
            <Form.Item name="current" label="Current password" rules={[{ required: true }]}><Input.Password autoComplete="current-password" /></Form.Item>
            <Form.Item name="password" label="New password" rules={[{ required: true, min: 12, message: 'At least 12 characters' }]}><Input.Password autoComplete="new-password" /></Form.Item>
            <Paragraph type="secondary" style={{ fontSize: 12 }}>Changing the password signs you out on every device.</Paragraph>
            <Button type="primary" htmlType="submit">Change password</Button>
          </Form>) },
        { key: 'r', label: 'Recovery codes', children: codes ? (
          <div><Alert type="warning" showIcon message="Save these now. They replace your old codes and will not be shown again." style={{ marginBottom: 12 }} />
            <div className="codes">{codes.map((c) => <code key={c}>{c}</code>)}</div>
            <Button style={{ marginTop: 12 }} onClick={() => { navigator.clipboard?.writeText(codes.join('\n')); message.success('Copied'); }}>Copy</Button></div>
        ) : (
          <Form form={rc} layout="vertical" onFinish={newCodes} style={{ maxWidth: 420 }}>
            <Paragraph>Make a new set of 10 recovery codes. Your old codes stop working.</Paragraph>
            <Form.Item name="code" label="Current code from your authenticator app" rules={[{ required: true, pattern: /^\d{6}$/, message: '6 digits' }]}><Input inputMode="numeric" maxLength={6} /></Form.Item>
            <Button type="primary" htmlType="submit">Make new codes</Button>
          </Form>) },
      ]} />
    </Card>
  );
}

// ------------------------------------------------------------------ audit log
export function AuditPage() {
  const { me } = useSession();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({});
  const [chain, setChain] = useState(null);
  const load = useCallback(() => {
    const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v).map(([k, v]) => [k, v])).toString();
    api.get(`/hosp/audit${p ? `?${p}` : ''}`).then((r) => setRows(r.data.data)).catch((e) => { setRows([]); message.error(err(e)); });
  }, [f]);
  useEffect(() => { load(); }, [load]);
  if (!can(me, ROLE.GOV)) return <Alert type="info" message="Only administrators and quality staff can read the audit log." />;
  return (
    <Card title="Audit log" extra={<Button onClick={() => api.get('/hosp/audit/verify').then((r) => setChain(r.data)).catch((e) => message.error(err(e)))}>Check integrity</Button>}>
      {chain && <Alert style={{ marginBottom: 12 }} showIcon type={chain.intact ? 'success' : 'error'}
        message={chain.intact ? `Intact: ${chain.checked} entries checked, none changed or removed.` : `Broken at entry ${chain.broken_at}: an entry was changed, removed or inserted.`} />}
      <Space wrap style={{ marginBottom: 12 }}>
        <Select allowClear placeholder="Action" style={{ width: 160 }} onChange={(v) => setF({ ...f, action: v })}
          options={['view', 'create', 'update', 'delete', 'login', 'login_failed', 'logout', 'staff_change', 'note'].map((x) => ({ value: x, label: x }))} />
        <Input allowClear placeholder="Resource (e.g. patients)" style={{ width: 200 }} onChange={(e) => setF({ ...f, resource: e.target.value })} />
        <Input allowClear placeholder="Record id" style={{ width: 120 }} onChange={(e) => setF({ ...f, resource_id: e.target.value })} />
        <DatePicker placeholder="From" onChange={(d) => setF({ ...f, from: d ? d.format('YYYY-MM-DD') : null })} />
        <DatePicker placeholder="To" onChange={(d) => setF({ ...f, to: d ? d.format('YYYY-MM-DD') : null })} />
      </Space>
      <Table rowKey="id" size="small" loading={rows === null} dataSource={rows || []} scroll={{ x: 'max-content' }} pagination={{ pageSize: 50 }} columns={[
        { title: 'When', dataIndex: 'at', render: show }, { title: 'Who', dataIndex: 'user' }, { title: 'Action', dataIndex: 'action', render: (v) => <Tag>{v}</Tag> },
        { title: 'Record', render: (_, r) => [r.resource, r.resource_id].filter(Boolean).join(' #') || '-' }, { title: 'Result', dataIndex: 'status' },
        { title: 'Detail', dataIndex: 'detail', render: show }, { title: 'IP', dataIndex: 'ip' }]} />
    </Card>
  );
}

// ------------------------------------------------------------------ reports
const REPORTS = { 'patient-safety': 'Patient safety', quality: 'Quality summary', compliance: 'Compliance', occupancy: 'Bed occupancy', 'infection-control': 'Infection control', waste: 'Waste', feedback: 'Patient feedback', 'staff-competency': 'Staff competency' };

const Flat = ({ data, prefix = '' }) => {
  const items = [];
  const walk = (o, p) => Object.entries(o || {}).forEach(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, `${p}${k.replace(/_/g, ' ')} · `);
    else items.push({ key: p + k, label: `${p}${k.replace(/_/g, ' ')}`, children: Array.isArray(v) ? `${v.length} item(s)` : show(v) });
  });
  walk(data, prefix);
  return <Descriptions size="small" column={1} bordered items={items} />;
};

export function ReportsPage() {
  const [rows, setRows] = useState(null);
  const [view, setView] = useState(null);
  const load = useCallback(() => { api.get(H('/reports')).then((r) => setRows(listOf(r.data))).catch((e) => { setRows([]); message.error(err(e)); }); }, []);
  useEffect(() => { load(); }, [load]);
  const gen = async (k) => { try { const r = await api.post(H(`/reports/${k}`)); setView(r.data.data); load(); } catch (e) { message.error(err(e)); } };
  return (
    <Card title="Reports">
      <Space wrap style={{ marginBottom: 16 }}>{Object.entries(REPORTS).map(([k, v]) => <Button key={k} onClick={() => gen(k)}>{v}</Button>)}</Space>
      <Table rowKey="id" loading={rows === null} dataSource={rows || []} pagination={{ pageSize: 20, hideOnSinglePage: true }} columns={[
        { title: 'Report', dataIndex: 'title' }, { title: 'Made', dataIndex: 'created_at', render: show }, { title: 'By', dataIndex: 'created_by' },
        { title: '', render: (_, r) => <Space><Button size="small" onClick={() => setView(r)}>Open</Button>
          <Popconfirm title="Remove this report?" onConfirm={() => api.delete(H(`/reports/${r.id}`)).then(load).catch((e) => message.error(err(e)))}><Button size="small" danger>Remove</Button></Popconfirm></Space> }]} />
      <Modal open={!!view} title={view?.title} footer={null} onCancel={() => setView(null)} width={720}>
        {view && <><Paragraph type="secondary">Made {show(view.created_at)} from the records in the system at that time.</Paragraph><Flat data={view.data} /></>}
      </Modal>
    </Card>
  );
}

// ------------------------------------------------------------------ notifications
export function NotificationsPage() {
  const { me } = useSession();
  const [rows, setRows] = useState(null);
  const [form] = Form.useForm();
  const [canWrite, setCanWrite] = useState(false);
  const load = useCallback(() => { api.get(H('/notifications')).then((r) => { setRows(listOf(r.data)); setCanWrite(!!r.data.can_write); }).catch((e) => { setRows([]); message.error(err(e)); }); }, []);
  useEffect(() => { load(); }, [load]);
  const send = async (v) => { try { await api.post(H('/notifications'), v); message.success('Sent'); form.resetFields(); load(); } catch (e) { message.error(err(e)); } };
  return (
    <Card title="Notifications">
      {canWrite && (
        <Form form={form} layout="vertical" onFinish={send} style={{ maxWidth: 560, marginBottom: 16 }}>
          <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input maxLength={160} /></Form.Item>
          <Form.Item name="message" label="Message" rules={[{ required: true }]}><Input.TextArea maxLength={2000} autoSize={{ minRows: 2 }} /></Form.Item>
          <Space wrap>
            <Form.Item name="priority" label="Priority"><Select style={{ width: 140 }} options={['low', 'normal', 'high', 'urgent'].map((x) => ({ value: x, label: x }))} /></Form.Item>
            <Form.Item name="target_role" label="Only for a role (optional)"><Select allowClear style={{ width: 240 }} options={[
              'hospital_admin', 'medical_director', 'doctor', 'nurse', 'pharmacist', 'lab_scientist', 'radiographer', 'quality_officer', 'infection_control', 'reception', 'other_staff'].map((x) => ({ value: x, label: x.replace(/_/g, ' ') }))} /></Form.Item>
          </Space>
          <Button type="primary" htmlType="submit">Send</Button>
        </Form>
      )}
      <List loading={rows === null} dataSource={rows || []} locale={{ emptyText: 'No notifications.' }} renderItem={(n) => (
        <List.Item actions={[n.url && n.url.startsWith('/app') && <Link key="o" to={n.url} onClick={() => { if (!n.read) api.patch(H(`/notifications/${n.id}/read`)).catch(() => {}); }}>Open</Link>,
          !n.read && <Button size="small" key="r" onClick={() => api.patch(H(`/notifications/${n.id}/read`)).then(load)}>Mark read</Button>].filter(Boolean)}>
          <List.Item.Meta title={<Space>{!n.read && <Tag color="blue">new</Tag>}{n.priority && n.priority !== 'normal' && <Tag color={n.priority === 'urgent' ? 'red' : 'orange'}>{n.priority}</Tag>}{n.title}</Space>}
            description={<><div>{n.message}</div><Text type="secondary" style={{ fontSize: 12 }}>{show(n.created_at)} · {n.created_by || 'SafeTrack Hospital'}</Text></>} />
        </List.Item>)} />
      <Text type="secondary" style={{ fontSize: 12 }}>{me.role_name}</Text>
    </Card>
  );
}

// ------------------------------------------------------------------ settings
export function SettingsPage() {
  const { me } = useSession();
  const [ai, setAi] = useState(null);
  const load = useCallback(() => { api.get(H('/ai-capabilities')).then((r) => setAi(r.data)).catch((e) => message.error(err(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = async (k, v) => { try { await api.patch(H(`/ai-services/${k}`), { enabled: v }); load(); } catch (e) { message.error(err(e)); } };
  return (
    <Card title="Settings">
      <Descriptions size="small" column={1} style={{ marginBottom: 16 }} items={[
        { key: 'h', label: 'Hospital', children: me.hospital?.name }, { key: 'c', label: 'Country', children: show(me.hospital?.country) },
        { key: 't', label: 'Trial ends', children: show(me.trial_ends_at) }]} />
      <Card size="small" title="AI decision support (off until you switch it on)">
        {ai && <Paragraph type="secondary">{ai.note}</Paragraph>}
        <List dataSource={ai?.data || []} renderItem={(x) => <List.Item actions={[<Switch key="s" checked={x.enabled} onChange={(v) => toggle(x.key, v)} disabled={!can(me, ROLE.ADMIN)} />]}>{x.name}</List.Item>} />
      </Card>
    </Card>
  );
}

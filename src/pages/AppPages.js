// Signed-in area: shell + menu by role, dashboard, patients and the patient chart, records pages.
import React, { useCallback, useEffect, useState } from 'react';
import { Link, Redirect, Route, Switch, useHistory, useLocation, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Descriptions, Drawer, Empty, Form, Input, Layout, List, Menu, Modal, Row, Space, Statistic, Table, Tabs, Tag, Typography, message } from 'antd';
import {
  AlertOutlined, AreaChartOutlined, AuditOutlined, BellOutlined, DashboardOutlined, FileTextOutlined, LogoutOutlined, MedicineBoxOutlined, MenuOutlined,
  SafetyCertificateOutlined, SettingOutlined, SoundOutlined, TeamOutlined, ToolOutlined, UserOutlined, WarningOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { err, H, listOf } from '../lib/api';
import { ROLE, can, useSession } from '../lib/session';
import { CLINICAL, GROUPS, RESOURCES } from '../lib/resources';
import RecordList, { show } from '../components/RecordList';
import { FieldItem, fromForm } from '../components/Fields';
import { AuditPage, NotificationsPage, ReportsPage, SecurityPage, SettingsPage, StaffPage } from './AdminPages';
import { AssetsPage, EquipmentPage, IncidentsPage, InventoryPage, MaintenancePage, OpsTiles, SpeakUpPage } from './OpsPages';
import { ALLERGY_TAG, MarTab, MedicationRound, MedicationSafety, MedTile } from './MedsPages';
import AnalysisPage from './AnalysisPage';

const { Sider, Header, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

// ------------------------------------------------------------------ shell
function AppShell({ children }) {
  const { me, signOut } = useSession();
  const loc = useLocation();
  const history = useHistory();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  useEffect(() => { api.get(H('/notifications')).then((r) => setUnread(listOf(r.data).filter((n) => !n.read).length)).catch(() => {}); }, [loc.pathname]);
  const resItems = GROUPS.map((g) => {
    const kids = Object.entries(RESOURCES).filter(([, c]) => c.group === g.key && !c.hidden && c.read.includes(me.role)).map(([k, c]) => ({ key: `/app/r/${k}`, label: c.title }));
    return kids.length ? { key: g.key, label: g.label, children: kids } : null;
  }).filter(Boolean);
  const items = [
    { key: '/app', icon: <DashboardOutlined />, label: 'Dashboard' },
    ...(can(me, ROLE.CLINICAL) || me.role === 'reception' ? [{ key: '/app/patients', icon: <MedicineBoxOutlined />, label: 'Patients' }] : []),
    { key: '/app/incidents', icon: <WarningOutlined />, label: 'Incident reporting' },
    ...(can(me, ROLE.CLINICAL) ? [{ key: 'meds', icon: <MedicineBoxOutlined />, label: 'Medicines', children: [
      { key: '/app/medication-round', label: 'Medication round' },
      ...([...ROLE.GOV, 'pharmacist'].includes(me.role) ? [{ key: '/app/medication-safety', label: 'Medication safety' }] : [])] }] : []),
    { key: 'records', icon: <FileTextOutlined />, label: 'Records', children: resItems },
    { key: 'ops', icon: <ToolOutlined />, label: 'Equipment and stock', children: [
      { key: '/app/maintenance', label: 'Equipment maintenance' }, { key: '/app/inventory', label: 'Inventory' }, { key: '/app/assets', label: 'Assets' }] },
    { key: '/app/speak-up', icon: <SoundOutlined />, label: 'Speak up' },
    { key: '/app/notifications', icon: <BellOutlined />, label: <span>Notifications {unread ? <Badge count={unread} size="small" /> : null}</span> },
    ...([...ROLE.GOV, 'pharmacist', 'infection_control'].includes(me.role) ? [{ key: '/app/analysis', icon: <AreaChartOutlined />, label: 'Analysis' }] : []),
    ...(can(me, ROLE.GOV) ? [{ key: '/app/reports', icon: <AlertOutlined />, label: 'Reports' }, { key: '/app/audit', icon: <AuditOutlined />, label: 'Audit log' }] : []),
    ...(can(me, ROLE.ADMIN) ? [{ key: '/app/staff', icon: <TeamOutlined />, label: 'Staff and invites' }, { key: '/app/settings', icon: <SettingOutlined />, label: 'Settings' }] : []),
    { key: '/app/security', icon: <SafetyCertificateOutlined />, label: 'My security' },
  ];
  const menu = <Menu mode="inline" selectedKeys={[loc.pathname]} defaultOpenKeys={['records']} items={items} onClick={({ key }) => { if (key.startsWith('/')) { history.push(key); setOpen(false); } }} />;
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={250} breakpoint="lg" collapsedWidth={0} trigger={null} className="app-sider">
        <div className="sider-brand"><span className="logo-mark">+</span> {me.hospital?.name || 'Hospital'}</div>{menu}
      </Sider>
      <Layout>
        <Header className="app-header">
          <Button className="menu-btn" type="text" icon={<MenuOutlined />} onClick={() => setOpen(true)} aria-label="Menu" />
          <span className="header-title">SafeTrack Hospital</span>
          <Space>
            <Text className="header-user"><UserOutlined /> {me.name} · {me.role_name}</Text>
            <Button icon={<LogoutOutlined />} onClick={() => signOut()}>Sign out</Button>
          </Space>
        </Header>
        {me.trial_ends_at && <Alert banner type="info" message={`Trial until ${show(me.trial_ends_at)}.`} />}
        {me.mfa_exempt && <Alert banner type="warning" message="Test account: two-step sign-in is switched off. Do not enter real patient data." />}
        <Content className="app-content">{children}</Content>
      </Layout>
      <Drawer open={open} onClose={() => setOpen(false)} placement="left" width={260} title={me.hospital?.name}>{menu}</Drawer>
    </Layout>
  );
}

// ------------------------------------------------------------------ dashboard
function Dashboard() {
  const { me } = useSession();
  const [a, setA] = useState(null);
  const [h, setH] = useState(null);
  const [e, setE] = useState(null);
  useEffect(() => {
    if (can(me, ROLE.CLINICAL)) api.get(H('/analytics')).then((r) => setA(r.data.data)).catch((x) => setE(err(x)));
    api.get(H('/system-health')).then((r) => setH(r.data.data)).catch(() => {});
  }, [me]);
  const stat = (title, value, suffix) => <Col xs={12} md={6}><Card size="small"><Statistic title={title} value={value ?? '-'} suffix={value != null ? suffix : undefined} /></Card></Col>;
  return (
    <div>
      <Title level={3}>Good to see you, {(me.name.split(' ').find((w) => !/^(dr|prof|mr|mrs|ms|miss|nurse|sister)\.?$/i.test(w)) || me.name)}</Title>
      {e && <Alert type="error" showIcon message={e} style={{ marginBottom: 12 }} />}
      <QuickActions />
      {can(me, ROLE.CLINICAL) && <News2Now />}
      {['nurse', 'doctor', 'medical_director', 'pharmacist'].includes(me.role) && <MedTile />}
      <OpsTiles />
      {a && (
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          {stat('Patients', a.patients?.total)}
          {a.beds?.total ? stat('Bed occupancy', a.beds.occupancy_pct, '%') : <Col xs={12} md={6}><Card size="small"><Statistic title="Bed occupancy" value="No beds set up" valueStyle={{ fontSize: 18 }} /></Card></Col>}
          {stat('Adverse events (30 days)', a.adverse_events_30d?.total)}
          {stat('Open adverse events', a.adverse_events_30d?.open)}
          {stat('Lab results pending', a.lab_results_pending)}
          {stat('Imaging scheduled', a.imaging_scheduled)}
          {stat('NEWS2 5 or more (30 days)', a.news2_5_or_more_30d)}
          {stat('Active staff', a.staff)}
        </Row>
      )}
      {h && (
        <Card title="System health" size="small">
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}><Card size="small"><Statistic title={<span title={h.uptime_method || ''}>Uptime (30 days, self-measured)</span>} value={h.uptime ? parseFloat(h.uptime) : 'Measuring'}
              suffix={h.uptime ? '%' : undefined} valueStyle={h.uptime ? undefined : { fontSize: 18 }} /></Card></Col>
            {stat('Server response', h.responseTime ? parseInt(h.responseTime, 10) : null, 'ms')}
            {stat('Signed in now', h.activeUsers)}
            {stat('Open work items', h.pendingJobs)}
          </Row>
          <List size="small" style={{ marginTop: 12 }} dataSource={h.services} renderItem={(s) => (
            <List.Item><Space><Tag color={s.status === 'operational' ? 'green' : s.status === 'warning' ? 'orange' : 'red'}>{s.status}</Tag><Text strong>{s.name}</Text><Text type="secondary">{s.detail}</Text></Space></List.Item>)} />
        </Card>
      )}
    </div>
  );
}

function QuickActions() {
  const history = useHistory();
  return (
    <Space wrap style={{ marginBottom: 16 }}>
      <Button type="primary" icon={<WarningOutlined />} onClick={() => history.push('/app/incidents?report=1')}>Report an incident</Button>
      <Button onClick={() => history.push('/app/r/adverse-events?add=1')}>Record an adverse event</Button>
      <Button icon={<ToolOutlined />} onClick={() => history.push('/app/maintenance?fault=1')}>Report a fault</Button>
      <Button icon={<SoundOutlined />} onClick={() => history.push('/app/speak-up')}>Raise a concern</Button>
    </Space>
  );
}

function News2Now() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get(H('/news2/current')).then((r) => setD(r.data.data)).catch(() => {}); }, []);
  if (!d) return null;
  return (
    <Card size="small" style={{ marginBottom: 16 }} className={d.count ? 'stat-warn' : ''}
      title={<Space><AlertOutlined />Patients with NEWS2 5 or more now: <Text strong>{d.count}</Text></Space>}>
      {d.count === 0 ? <Text type="secondary">No admitted patient's latest observations score 5 or more.</Text> : (
        <List size="small" dataSource={d.patients} renderItem={(x) => (
          <List.Item actions={[<Link key="o" to={`/app/patients/${x.patient_id}`}>Open chart</Link>]}>
            <Space wrap><Tag color={x.score >= 7 ? 'red' : 'orange'}>NEWS2 {x.score} · {x.risk}</Tag><Text strong>{x.patient}</Text>
              <Text type="secondary">{[x.mrn, x.department, x.bed ? `bed ${x.bed}` : null].filter(Boolean).join(' · ')} · {x.hours_ago} h ago</Text></Space>
          </List.Item>)} />)}
    </Card>
  );
}

// ------------------------------------------------------------------ patients
const ADMIT_FIELDS = [
  { name: 'first_name', label: 'First name', type: 'text', required: true }, { name: 'last_name', label: 'Last name', type: 'text', required: true },
  { name: 'dob', label: 'Date of birth', type: 'date', required: true }, { name: 'gender', label: 'Sex', type: 'select', options: ['Female', 'Male', 'Other', 'Unknown'].map((x) => ({ value: x, label: x })) },
  { name: 'phone', label: 'Phone', type: 'text' }, { name: 'department', label: 'Department', type: 'department_name', required: true },
  { name: 'ward', label: 'Ward', type: 'text' }, { name: 'bed_number', label: 'Bed number', type: 'number', min: 1, max: 100000, required: true },
  { name: 'diagnosis', label: 'Reason for admission', type: 'textarea' }, { name: 'allergies', label: 'Allergies', type: 'text' },
  { name: 'emergency_contact', label: 'Emergency contact', type: 'text' }, { name: 'emergency_phone', label: 'Emergency phone', type: 'text' },
];

function Patients() {
  const { me } = useSession();
  const history = useHistory();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => { api.get(H('/patients')).then((r) => setRows(listOf(r.data, 'patients'))).catch((e) => { setRows([]); message.error(err(e)); }); }, []);
  useEffect(() => { load(); }, [load]);
  const admit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try { await api.post(H('/patients/admit'), fromForm(ADMIT_FIELDS, v)); message.success('Patient admitted'); setOpen(false); form.resetFields(); load(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const shown = (rows || []).filter((p) => !q || `${p.first_name} ${p.last_name} ${p.mrn}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Card title="Patients" extra={(can(me, ROLE.CLINICAL) || me.role === 'reception') && <Button type="primary" onClick={() => setOpen(true)}>Admit patient</Button>}>
      <Input.Search allowClear placeholder="Name or MRN" style={{ width: 260, marginBottom: 12 }} onChange={(e) => setQ(e.target.value)} />
      <Table rowKey="id" loading={rows === null} dataSource={shown} scroll={{ x: 'max-content' }} pagination={{ pageSize: 25, hideOnSinglePage: true }}
        onRow={(r) => ({ onClick: () => history.push(`/app/patients/${r.id}`), style: { cursor: 'pointer' } })}
        columns={[{ title: 'MRN', dataIndex: 'mrn' }, { title: 'Name', render: (_, r) => `${r.first_name || ''} ${r.last_name || ''}` },
          { title: 'Department', dataIndex: 'department' }, { title: 'Bed', dataIndex: 'bed_number' }, { title: 'Status', dataIndex: 'status', render: (v) => <Tag>{v || '-'}</Tag> },
          { title: 'Admitted', dataIndex: 'admission_date', render: show }]} />
      <Modal open={open} title="Admit patient" onCancel={() => setOpen(false)} onOk={admit} okText="Admit" confirmLoading={busy} width={680} destroyOnClose>
        <Form form={form} layout="vertical" requiredMark="optional"><Row gutter={12}>{ADMIT_FIELDS.map((f) => <Col xs={24} md={f.type === 'textarea' ? 24 : 12} key={f.name}><FieldItem f={f} /></Col>)}</Row></Form>
      </Modal>
    </Card>
  );
}

const NEWS_COLOR = { low: 'green', 'low-medium': 'gold', medium: 'orange', high: 'red' };

function PatientChart() {
  const { id } = useParams();
  const { me } = useSession();
  const [p, setP] = useState(null);
  const [e, setE] = useState(null);
  const [key, setKey] = useState(0);
  useEffect(() => { api.get(H(`/patients/${id}`)).then((r) => setP(r.data.data || r.data.patient || r.data)).catch((x) => setE(err(x))); }, [id, key]);
  const [allergyRecs, setAllergyRecs] = useState([]);
  useEffect(() => {
    if (!can(me, ROLE.CLINICAL)) return;
    api.get(H(CLINICAL.records.list(id))).then((r) => setAllergyRecs(listOf(r.data, 'records').filter((x) => String(x.record_type).toLowerCase() === 'allergy' && String(x.status || 'active').toLowerCase() === 'active').map((x) => x.title))).catch(() => setAllergyRecs([]));
  }, [id, key, me]);
  if (e) return <Alert type="error" showIcon message={e} />;
  if (!p) return <Card loading />;
  const clinicalRead = can(me, ROLE.CLINICAL);
  const medCols = [{ title: 'Checks', key: 'chk', width: 230, render: (_, r) => <Space size={[4, 4]} wrap>
    {r.allergy_status && <Tag color={ALLERGY_TAG[r.allergy_status]?.[0]} title={(r.allergy_check?.matches || []).map((m) => m.note).join(' ')}>{ALLERGY_TAG[r.allergy_status]?.[1]}</Tag>}
    {r.allergy_status === 'override' && r.allergy_check?.reason && <div style={{ fontSize: 12, color: '#a8071a', marginTop: 2 }} data-testid="override-reason">Override reason: {r.allergy_check.reason}</div>}
    {r.allergy_status === 'acknowledged' && r.allergy_check?.reason && <div style={{ fontSize: 12, color: '#8c6d1f', marginTop: 2 }}>Caution note: {r.allergy_check.reason}</div>}
    {r.verified ? <Tag color="green">Verified by {r.verified_by} {dayjs(r.verified_at + 'Z').format('D MMM HH:mm')}</Tag>
      : r.awaiting_pharmacist ? <Tag color="blue">Pharmacist notified {dayjs(r.pharmacist_notified_at + 'Z').format('D MMM HH:mm')}: awaiting review</Tag> : <Tag>Not verified</Tag>}
    {r.prn ? <Tag color="blue">PRN</Tag> : r.dose_times?.length ? <Tag>{r.dose_times.join(' ')}</Tag> : null}</Space> }];
  const medActions = (r, reload) => (!r.verified && !r.entered_in_error ? (me.role === 'pharmacist'
    ? <Button size="small" onClick={() => api.post(H(`/prescriptions/${r.id}/verify`)).then(() => { message.success('Verified'); reload(); }).catch((x) => message.error(err(x)))}>Verify</Button>
    : !r.awaiting_pharmacist && ['doctor', 'medical_director', 'nurse', ...ROLE.GOV].includes(me.role) && (
      <Button size="small" onClick={() => api.post(H(`/prescriptions/${r.id}/notify-pharmacist`)).then((x) => { message.success(`Pharmacist notified at ${dayjs(x.data.data.pharmacist_notified_at + 'Z').format('HH:mm')}: awaiting review`); reload(); }).catch((x) => message.error(err(x)))}>Ask pharmacist</Button>)) : null);
  const tabs = [];
  Object.entries(CLINICAL).forEach(([k, cfg]) => {
    tabs.push({
      key: k, label: cfg.title,
      children: <RecordList key={`${k}-${key}`} cfg={{ ...cfg, list: cfg.list(id) }} listPath={cfg.list(id)} createExtra={{ patient_id: Number(id) }} clinical onChanged={() => setKey((x) => x)}
        rowActions={k === 'medications' ? medActions : undefined}
        extraColumns={k === 'vitals' ? [{ title: 'NEWS2', key: 'news2', width: 140, render: (_, r) => (r.news2 ? <Tag color={NEWS_COLOR[r.news2.risk]} title={r.news2.response}>{r.news2.score} · {r.news2.risk}</Tag> : <Text type="secondary">incomplete</Text>) }]
          : k === 'medications' ? medCols : undefined} />,
    });
    if (k === 'medications') tabs.push({ key: 'mar', label: 'Medication record', children: <MarTab patientId={id} /> });
  });
  return (
    <div>
      <Card style={{ marginBottom: 12 }}>
        <Title level={4} style={{ marginTop: 0 }}>{p.first_name} {p.last_name} <Text type="secondary" style={{ fontSize: 14 }}>MRN {p.mrn}</Text></Title>
        <Descriptions size="small" column={{ xs: 1, sm: 2, md: 4 }} items={[
          { key: 'dob', label: 'Date of birth', children: p.dob ? String(p.dob).slice(0, 10).split('-').reverse().join('/') : show(p.dob) }, { key: 'g', label: 'Sex', children: show(p.gender) },
          { key: 'd', label: 'Department', children: show(p.department) }, { key: 'b', label: 'Bed', children: show(p.bed_number) },
          { key: 's', label: 'Status', children: show(p.status) }, { key: 'a', label: 'Allergies', children: allergyText(p.allergies, allergyRecs) },
        ]} />
      </Card>
      {clinicalRead ? <Card><Tabs items={tabs} /></Card> : <Alert type="info" showIcon message="Your role can see admission details but not the clinical record." />}
      <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>Every view and change of this record is written to the hospital audit log. NEWS2 supports clinical judgement; it does not replace it.</Paragraph>
    </div>
  );
}

// Allergies on the patient record: a list of names or objects; "None recorded" when empty (see History and allergies for full entries).
function allergyText(a, recs = []) {
  let own = [];
  if (Array.isArray(a)) own = a.map((x) => (typeof x === 'object' && x ? [x.name || x.substance || x.allergen, x.reaction].filter(Boolean).join(': ') : String(x)));
  else if (a && typeof a === 'object') own = Object.values(a).map(String);
  else if (a) own = [String(a)];
  const all = [...new Set([...own, ...recs].filter(Boolean))];
  return all.length ? <Text type="danger" strong>{all.join(', ')}</Text> : 'None recorded';
}

// ------------------------------------------------------------------ records pages
function ResourcePage() {
  const { key } = useParams();
  const { me } = useSession();
  const cfg = RESOURCES[key];
  const [stats, setStats] = useState(null);
  const [resolve, setResolve] = useState(null);
  const [form] = Form.useForm();
  if (!cfg || !cfg.read.includes(me.role)) return <Empty description="This page is not available for your role." />;
  const actions = (r, reload) => (
    <>
      {cfg.resolve && can(me, ROLE.GOV) && r.status !== 'resolved' && <Button size="small" onClick={() => { form.resetFields(); setResolve({ r, reload }); }}>Close</Button>}
      {cfg.open && <Link to={cfg.open(r)}><Button size="small">Open</Button></Link>}
      {cfg.stats && <Button size="small" onClick={() => api.get(H(cfg.stats(r.id))).then((x) => setStats(x.data.data)).catch((x) => message.error(err(x)))}>Stats</Button>}
    </>
  );
  const doResolve = async () => {
    const v = await form.validateFields();
    try { await api.patch(H(cfg.resolve(resolve.r.id)), v); message.success('Closed'); resolve.reload(); setResolve(null); } catch (e) { message.error(err(e)); }
  };
  return (
    <Card title={cfg.title}>
      <RecordList key={key} cfg={cfg} autoAdd={new URLSearchParams(window.location.search).get('add') === '1'} rowActions={cfg.resolve || cfg.stats || cfg.open ? actions : undefined} />
      <Modal open={!!resolve} title="Close adverse event" onCancel={() => setResolve(null)} onOk={doResolve} okText="Close event" destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="root_cause" label="Root cause" rules={[{ required: true, min: 5, message: 'Record the root cause' }]}><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item>
          <Form.Item name="corrective_actions" label="Corrective actions" rules={[{ required: true, min: 5, message: 'Record the actions' }]}><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item>
          <Form.Item name="preventive_measures" label="Preventive measures"><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!stats} title={stats?.department} footer={null} onCancel={() => setStats(null)}>
        {stats && <Descriptions column={1} size="small" items={Object.entries(stats).filter(([k]) => k !== 'department').map(([k, v]) => ({ key: k, label: k.replace(/_/g, ' '), children: show(v) }))} />}
      </Modal>
    </Card>
  );
}

export default function AppArea() {
  const { me } = useSession();
  const loc = useLocation();
  if (!me) return <Redirect to={`/login?next=${encodeURIComponent(loc.pathname)}`} />;
  return (
    <AppShell>
      <Switch>
        <Route exact path="/app"><Dashboard /></Route>
        <Route exact path="/app/patients"><Patients /></Route>
        <Route path="/app/patients/:id"><PatientChart /></Route>
        <Route path="/app/r/:key"><ResourcePage /></Route>
        <Route path="/app/incidents"><IncidentsPage /></Route>
        <Route path="/app/inventory"><InventoryPage /></Route>
        <Route path="/app/assets"><AssetsPage /></Route>
        <Route path="/app/maintenance"><MaintenancePage /></Route>
        <Route path="/app/equipment/:id"><EquipmentPage /></Route>
        <Route path="/app/speak-up"><SpeakUpPage /></Route>
        <Route path="/app/medication-round"><MedicationRound /></Route>
        <Route path="/app/analysis"><AnalysisPage /></Route>
        <Route path="/app/medication-safety"><MedicationSafety /></Route>
        <Route path="/app/staff"><StaffPage /></Route>
        <Route path="/app/security"><SecurityPage /></Route>
        <Route path="/app/audit"><AuditPage /></Route>
        <Route path="/app/reports"><ReportsPage /></Route>
        <Route path="/app/notifications"><NotificationsPage /></Route>
        <Route path="/app/settings"><SettingsPage /></Route>
        <Route><Empty description={<span>Page not found. <Link to="/app">Dashboard</Link></span>} /></Route>
      </Switch>
    </AppShell>
  );
}

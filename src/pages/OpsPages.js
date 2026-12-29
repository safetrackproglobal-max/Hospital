// Incident reporting, inventory, assets, equipment maintenance (with QR tags) and speak up (guardians + settings).
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useHistory, useLocation, useParams } from 'react-router-dom';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, QRCode, Radio, Row,
  Select, Space, Statistic, Switch, Table, Tabs, Tag, Timeline, Typography, message,
} from 'antd';
import { CopyOutlined, DeleteOutlined, PlusOutlined, PrinterOutlined, ReloadOutlined, ToolOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { err, H, listOf } from '../lib/api';
import { ROLE, can, useSession } from '../lib/session';
import { RESOURCES } from '../lib/resources';
import RecordList, { show } from '../components/RecordList';
import { DepartmentSelect, PatientSelect, RecordSelect } from '../components/Fields';

const { Title, Text, Paragraph } = Typography;
const opt = (a) => a.map((x) => ({ value: x, label: x }));
const DT = 'YYYY-MM-DDTHH:mm:ssZ'; // with the timezone offset: stored in UTC
const MAINT = [...ROLE.GOV, 'other_staff', 'radiographer', 'lab_scientist'];
const STOCK = [...ROLE.GOV, 'nurse', 'pharmacist', 'lab_scientist', 'other_staff'];
const HARM_COLOR = { 'No harm': 'green', 'Low harm': 'blue', 'Moderate harm': 'orange', 'Severe harm': 'red', Death: 'magenta' };
const PRIO_COLOR = { Urgent: 'red', High: 'orange', Medium: 'blue', Low: 'default' };

const Stat = ({ title, value, suffix, warn, md = 4 }) => (
  <Col xs={12} md={md}><Card size="small" className={warn ? 'stat-warn' : ''}><Statistic title={title} value={value ?? '-'} suffix={value != null ? suffix : undefined} /></Card></Col>
);

// one-hue bars with the value written out (no colour-only meaning)
export const Bars = ({ data, valueKey = 'count', labelKey = 'name', fmt = (v) => v }) => {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  if (!data.length) return <Text type="secondary">Nothing yet.</Text>;
  return (
    <div className="bars">{data.map((d) => (
      <div className="bar-row" key={d[labelKey]}>
        <span className="bar-label" title={d[labelKey]}>{d[labelKey]}</span>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${((Number(d[valueKey]) || 0) / max) * 100}%` }} /></div>
        <span className="bar-val">{fmt(d[valueKey])}</span>
      </div>))}
    </div>
  );
};

const Months = ({ data }) => {
  const max = Math.max(1, ...data.map((m) => m.incidents + m.near_misses));
  return (
    <div className="months" role="img" aria-label="Reports per month">
      {data.map((m) => {
        const t = m.incidents + m.near_misses;
        return (
          <div className="month" key={m.month} title={`${dayjs(`${m.month}-01`).format('MMM YYYY')}: ${m.incidents} incidents, ${m.near_misses} near misses`}>
            <span className="month-val">{t || ''}</span>
            <div className="month-col"><div className="month-fill" style={{ height: `${(t / max) * 100}%` }} /></div>
            <span className="month-lbl">{dayjs(`${m.month}-01`).format('MMM')}</span>
          </div>
        );
      })}
    </div>
  );
};

// ================================================================== incidents
export function IncidentsPage() {
  const { me } = useSession();
  const gov = can(me, ROLE.GOV);
  const [rows, setRows] = useState(null);
  const [sum, setSum] = useState(null);
  const [opts, setOpts] = useState(null);
  const qs = new URLSearchParams(useLocation().search);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState(qs.get('status') || undefined);
  const [category, setCategory] = useState(qs.get('category') || undefined);
  const [reporting, setReporting] = useState(qs.get('report') === '1');
  const [openRow, setOpenRow] = useState(null);
  const load = useCallback(() => {
    api.get(H('/incidents')).then((r) => setRows(listOf(r.data))).catch((e) => { setRows([]); message.error(err(e)); });
    if (gov) api.get(H('/incidents/summary')).then((r) => setSum(r.data.data)).catch(() => {});
  }, [gov]);
  useEffect(() => { load(); api.get(H('/incidents/options')).then((r) => setOpts(r.data.data)).catch(() => {}); }, [load]);
  const shown = (rows || []).filter((r) => (!status || r.status === status) && (!category || r.category === category) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
  const cols = [
    { title: 'Reference', dataIndex: 'reference', key: 'ref', render: (v, r) => <Button type="link" size="small" onClick={() => setOpenRow(r)} style={{ padding: 0 }}>{v}</Button> },
    { title: 'What happened', dataIndex: 'title', key: 't', ellipsis: true },
    { title: 'Category', dataIndex: 'category', key: 'c' },
    { title: 'Harm', key: 'h', render: (_, r) => <Tag color={HARM_COLOR[r.harm_confirmed || r.harm]}>{r.incident_type === 'Near miss' ? 'Near miss' : (r.harm_confirmed || r.harm)}</Tag> },
    { title: 'Status', dataIndex: 'status', key: 's' },
    { title: 'When', dataIndex: 'occurred_at', key: 'w', render: show },
    { title: '', key: 'f', render: (_, r) => <Space size={4} wrap>{r.triage_overdue && <Tag color="red">Triage overdue</Tag>}{r.candour_pending && <Tag color="red">Candour pending</Tag>}{r.actions_overdue > 0 && <Tag color="orange">{r.actions_overdue} action(s) late</Tag>}</Space> },
  ];
  return (
    <div>
      <Card className="page-head">
        <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
          <div><Title level={3} style={{ margin: 0 }}>Incident reporting</Title>
            <Text type="secondary">{gov ? 'All incidents and near misses in this hospital.' : 'Report anything that harmed or could have harmed someone. You see the reports you made.'}</Text></div>
          <Button type="primary" size="large" icon={<WarningOutlined />} onClick={() => setReporting(true)}>Report an incident</Button>
        </Space>
      </Card>
      {gov && sum && (
        <>
          <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
            <Stat title="Open" value={sum.open} /><Stat title="Triage overdue" value={sum.triage_overdue} warn={sum.triage_overdue > 0} />
            <Stat title="Candour pending" value={sum.candour_pending} warn={sum.candour_pending > 0} /><Stat title="Actions overdue" value={sum.actions_overdue} warn={sum.actions_overdue > 0} />
            <Stat title="Near-miss share" value={sum.near_miss_share_pct} suffix="%" /><Stat title="Median days to close" value={sum.median_days_to_close} />
          </Row>
          <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
            <Col xs={24} lg={10}><Card size="small" title="Reports per month (last 12)"><Months data={sum.by_month} /></Card></Col>
            <Col xs={24} md={12} lg={7}><Card size="small" title="By harm"><Bars data={sum.by_harm} /></Card></Col>
            <Col xs={24} md={12} lg={7}><Card size="small" title="Top categories"><Bars data={sum.by_category.slice(0, 6)} /></Card></Col>
            {sum.top_factors.length > 0 && <Col xs={24} md={12}><Card size="small" title="Contributing factors found"><Bars data={sum.top_factors} /></Card></Col>}
            {sum.top_locations.length > 0 && <Col xs={24} md={12}><Card size="small" title="Where they happen"><Bars data={sum.top_locations} /></Card></Col>}
          </Row>
        </>
      )}
      <Card style={{ marginTop: gov ? 0 : 12 }}>
        <Space style={{ marginBottom: 12 }} wrap>
          <Input.Search allowClear placeholder="Search" style={{ width: 220 }} onChange={(e) => setQ(e.target.value)} />
          <Select allowClear placeholder="Any status" style={{ width: 180 }} value={status} onChange={setStatus} options={opt(opts?.statuses || [])} />
          <Select allowClear showSearch placeholder="Any category" style={{ width: 220 }} value={category} onChange={setCategory} options={opt(opts?.categories || [])} />
          <Button icon={<ReloadOutlined />} onClick={load} aria-label="Reload" />
        </Space>
        <Table rowKey="id" size="middle" loading={rows === null} dataSource={shown} columns={cols} scroll={{ x: 'max-content' }} pagination={{ pageSize: 20, hideOnSinglePage: true }}
          onRow={(r) => ({ onDoubleClick: () => setOpenRow(r) })} locale={{ emptyText: <Empty description="No incidents reported yet." /> }} />
      </Card>
      <ReportIncident open={reporting} opts={opts} onClose={() => setReporting(false)} onDone={() => { setReporting(false); load(); }} />
      <IncidentDrawer row={openRow} opts={opts} gov={gov} onClose={() => setOpenRow(null)} onSaved={(r) => { setOpenRow(r); load(); }} />
    </div>
  );
}

function ReportIncident({ open, opts, onClose, onDone }) {
  const { me } = useSession();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const type = Form.useWatch('incident_type', form);
  const canPickPatient = can(me, ROLE.CLINICAL) || me.role === 'reception';
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ incident_type: 'Incident', occurred_at: dayjs(), affected: 'Patient', harm: 'No harm' }); } }, [open, form]);
  const submit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try {
      const r = await api.post(H('/incidents'), { ...v, occurred_at: v.occurred_at.format(DT), harm: v.incident_type === 'Near miss' ? 'No harm' : v.harm });
      message.success(`Reported as ${r.data.data.reference}. Thank you for speaking up.`);
      onDone();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="Report an incident" onCancel={onClose} onOk={submit} okText="Send report" confirmLoading={busy} width={680} destroyOnClose>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="Report facts, not blame. Do not write patient names in the title; choose the patient below instead." />
      <Form form={form} layout="vertical" requiredMark="optional">
        <Form.Item name="incident_type" label="What are you reporting?">
          <Radio.Group options={[{ value: 'Incident', label: 'An incident (it reached someone)' }, { value: 'Near miss', label: 'A near miss (caught in time)' }]} />
        </Form.Item>
        <Form.Item name="title" label="Short title" rules={[{ required: true, message: 'Give a short title' }]}><Input maxLength={200} placeholder="e.g. Patient slipped near bed 4" /></Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="category" label="Category" rules={[{ required: true, message: 'Choose a category' }]}><Select showSearch options={opt(opts?.categories || [])} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="affected" label="Who was affected" rules={[{ required: true }]}><Select options={opt(['Patient', 'Staff', 'Visitor', 'Contractor', 'Organisation'])} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="harm" label="Harm" rules={[{ required: true }]}><Select disabled={type === 'Near miss'} options={opt(opts?.harm || [])} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="occurred_at" label="When" rules={[{ required: true }]}><DatePicker showTime format="D MMM YYYY HH:mm" style={{ width: '100%' }} disabledDate={(d) => d && d.isAfter(dayjs().endOf('day'))} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="department" label="Department"><DepartmentSelect byName /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="location" label="Exact place"><Input maxLength={160} placeholder="e.g. Bay B, bed 4" /></Form.Item></Col>
        </Row>
        {canPickPatient && <Form.Item name="patient_id" label="Patient (if a patient was involved)"><PatientSelect /></Form.Item>}
        <Form.Item name="description" label="What happened" rules={[{ required: true, message: 'Describe what happened' }]}><Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} maxLength={8000} /></Form.Item>
        <Form.Item name="immediate_actions" label="What was done straight away"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={4000} /></Form.Item>
        <Form.Item name="witnesses" label="Witnesses"><Input maxLength={300} /></Form.Item>
      </Form>
    </Modal>
  );
}

function IncidentDrawer({ row, opts, gov, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!row) return;
    form.resetFields();
    form.setFieldsValue({
      status: row.status, harm_confirmed: row.harm_confirmed, triage_notes: row.triage_notes, investigation_level: row.investigation_level, investigator: row.investigator,
      contributing_factors: row.contributing_factors || [], five_whys: [...(row.five_whys || []), '', '', '', '', ''].slice(0, 5), root_cause: row.root_cause, lessons: row.lessons,
      actions: (row.actions || []).map((a) => ({ ...a, due: a.due ? dayjs(a.due) : null })),
      candour_informed_at: row.candour_informed_at ? dayjs(row.candour_informed_at) : null, candour_by: row.candour_by, candour_apology: !!row.candour_apology,
      candour_letter_sent: row.candour_letter_sent ? dayjs(row.candour_letter_sent) : null, candour_notes: row.candour_notes,
    });
  }, [row, form]);
  if (!row) return null;
  const save = async (closeIt) => {
    const v = form.getFieldsValue(true);
    const body = {
      ...v, version: row.version, status: closeIt ? 'Closed' : v.status,
      five_whys: (v.five_whys || []).filter((x) => x && x.trim()),
      actions: (v.actions || []).filter((a) => a && a.text).map((a) => ({ ...a, due: a.due ? a.due.format('YYYY-MM-DD') : null })),
      candour_informed_at: v.candour_informed_at ? v.candour_informed_at.format(DT) : null,
      candour_letter_sent: v.candour_letter_sent ? v.candour_letter_sent.format('YYYY-MM-DD') : null,
    };
    setBusy(true);
    try { const r = await api.put(H(`/incidents/${row.id}`), body); message.success(closeIt ? 'Incident closed' : 'Saved'); onSaved(r.data.data); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const harm = row.harm_confirmed || row.harm;
  return (
    <Drawer open={!!row} onClose={onClose} width={Math.min(780, window.innerWidth)} title={<Space wrap>{row.reference}<Tag color={HARM_COLOR[harm]}>{harm}</Tag><Tag>{row.status}</Tag></Space>}
      extra={gov && row.status !== 'Closed' && <Space><Button onClick={() => save(false)} loading={busy}>Save</Button><Button type="primary" onClick={() => save(true)} loading={busy}>Save and close</Button></Space>}>
      <Title level={5} style={{ marginTop: 0 }}>{row.title}</Title>
      <Descriptions size="small" column={{ xs: 1, md: 2 }} bordered items={[
        { key: 1, label: 'Type', children: row.incident_type }, { key: 2, label: 'Category', children: row.category },
        { key: 3, label: 'Affected', children: row.affected }, { key: 4, label: 'When', children: show(row.occurred_at) },
        { key: 5, label: 'Department', children: show(row.department) }, { key: 6, label: 'Place', children: show(row.location) },
        { key: 7, label: 'Reported by', children: `${row.reported_by || '-'} (${row.reporter_role || ''})` }, { key: 8, label: 'Patient', children: row.patient_id ? <Link to={`/app/patients/${row.patient_id}`}>Open chart</Link> : '-' },
      ]} />
      <Paragraph style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}><Text strong>What happened: </Text>{row.description}</Paragraph>
      {row.immediate_actions && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><Text strong>Done straight away: </Text>{row.immediate_actions}</Paragraph>}
      {row.candour_required && <Alert type={row.candour_pending ? 'warning' : 'success'} showIcon style={{ marginBottom: 12 }}
        message={row.candour_pending ? 'Duty of candour: tell the patient or family what happened, apologise, and record it below.' : `Patient or family told ${show(row.candour_informed_at)}${row.candour_by ? ` by ${row.candour_by}` : ''}.`} />}
      {gov ? (
        <Form form={form} layout="vertical" disabled={row.status === 'Closed'}>
          <Tabs items={[
            { key: 'triage', label: 'Triage', children: (<>
              <Row gutter={12}>
                <Col xs={24} md={12}><Form.Item name="status" label="Status"><Select options={opt((opts?.statuses || []).filter((s) => s !== 'Closed'))} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="harm_confirmed" label="Harm confirmed by review"><Select allowClear options={opt(opts?.harm || [])} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="investigation_level" label="Investigation"><Select options={opt(['Not required', 'Local review', 'Full investigation'])} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="investigator" label="Investigator"><Input maxLength={128} /></Form.Item></Col>
              </Row>
              <Form.Item name="triage_notes" label="Triage notes"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={4000} /></Form.Item></>) },
            { key: 'inv', label: 'Investigation', children: (<>
              <Form.Item name="contributing_factors" label="Contributing factors"><Checkbox.Group options={opt(opts?.factors || [])} className="factor-grid" /></Form.Item>
              <Form.List name="five_whys">{(fields) => fields.map((f, i) => <Form.Item key={f.key} name={f.name} label={i === 0 ? 'Five whys' : undefined} style={{ marginBottom: 6 }}><Input maxLength={300} prefix={<Text type="secondary">Why {i + 1}?</Text>} /></Form.Item>)}</Form.List>
              <Form.Item name="root_cause" label="Root cause" style={{ marginTop: 12 }}><Input.TextArea autoSize={{ minRows: 2 }} maxLength={4000} /></Form.Item>
              <Form.Item name="lessons" label="Lessons to share"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={4000} /></Form.Item></>) },
            { key: 'act', label: `Actions${row.actions_open ? ` (${row.actions_open} open)` : ''}`, children: (
              <Form.List name="actions">{(fields, { add, remove }) => (<>
                {fields.map((f) => (
                  <Card size="small" key={f.key} style={{ marginBottom: 8 }}>
                    <Row gutter={8} align="middle">
                      <Col xs={24} md={11}><Form.Item name={[f.name, 'text']} label="Action" rules={[{ required: true, message: 'Describe the action' }]} style={{ marginBottom: 6 }}><Input maxLength={300} /></Form.Item></Col>
                      <Col xs={12} md={5}><Form.Item name={[f.name, 'owner']} label="Owner" style={{ marginBottom: 6 }}><Input maxLength={128} /></Form.Item></Col>
                      <Col xs={12} md={5}><Form.Item name={[f.name, 'due']} label="Due" style={{ marginBottom: 6 }}><DatePicker style={{ width: '100%' }} format="D MMM YYYY" /></Form.Item></Col>
                      <Col xs={18} md={2}><Form.Item name={[f.name, 'done']} label="Done" valuePropName="checked" style={{ marginBottom: 6 }}><Checkbox /></Form.Item></Col>
                      <Col xs={6} md={1}><Button type="text" danger icon={<DeleteOutlined />} aria-label="Remove action" onClick={() => remove(f.name)} /></Col>
                    </Row>
                  </Card>))}
                <Button icon={<PlusOutlined />} onClick={() => add({ done: false })}>Add an action</Button></>)}
              </Form.List>) },
            ...(row.candour_required ? [{ key: 'cand', label: 'Duty of candour', children: (
              <Row gutter={12}>
                <Col xs={24} md={12}><Form.Item name="candour_informed_at" label="Patient or family told on"><DatePicker showTime style={{ width: '100%' }} format="D MMM YYYY HH:mm" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="candour_by" label="Told by"><Input maxLength={128} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="candour_apology" label="Apology given" valuePropName="checked"><Switch /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="candour_letter_sent" label="Written follow-up sent"><DatePicker style={{ width: '100%' }} format="D MMM YYYY" /></Form.Item></Col>
                <Col span={24}><Form.Item name="candour_notes" label="Notes"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={2000} /></Form.Item></Col>
              </Row>) }] : []),
          ]} />
        </Form>
      ) : <Alert type="info" showIcon message="The quality team reviews every report. You will see the status change here." />}
      <Title level={5}>Timeline</Title>
      <Timeline items={(row.timeline || []).map((t) => ({ children: <span><Text strong>{t.event}</Text> <Text type="secondary">{show(t.at)} · {t.by}</Text></span> }))} />
    </Drawer>
  );
}

// ================================================================== inventory
const MOVE_HELP = { Receive: 'Stock delivered into the store.', Issue: 'Stock sent to a ward or used. The earliest expiry goes first; expired stock is never issued.',
  Count: 'You counted the shelf: enter the total you found.', Dispose: 'Expired or damaged stock thrown away. Expired batches go first.', Return: 'Unused stock coming back.' };

export function InventoryPage() {
  const { me } = useSession();
  const canMove = STOCK.includes(me.role);
  const [sum, setSum] = useState(null);
  const [k, setK] = useState(0);
  const [move, setMove] = useState(null);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const mtype = Form.useWatch('type', form);
  const loadSum = useCallback(() => api.get(H('/inventory/summary')).then((r) => setSum(r.data.data)).catch(() => {}), []);
  useEffect(() => { loadSum(); }, [loadSum, k]);
  const doMove = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try {
      const r = await api.post(H(`/stock-items/${move.r.id}/move`), { ...v, expiry: v.expiry ? v.expiry.format('YYYY-MM-DD') : null });
      message.success(`${v.type} saved. Now ${r.data.data.item.quantity} ${r.data.data.item.unit || ''} in stock.`);
      setMove(null); setK((x) => x + 1);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <div>
      <Card className="page-head"><Title level={3} style={{ margin: 0 }}>Inventory</Title><Text type="secondary">Stock by item and batch. Stock changes only through receive, issue, count, dispose and return, so every change is on record.</Text></Card>
      {sum && <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
        <Stat title="Items" value={sum.items} /><Stat title="Stock value" value={sum.value} precision={2} />
        <Stat title="Low stock" value={sum.low_stock.length} warn={sum.low_stock.length > 0} /><Stat title="Out of stock" value={sum.out_of_stock} warn={sum.out_of_stock > 0} />
        <Stat title="Expiring or expired (60 days)" value={sum.expiring.length} warn={sum.expiring.some((x) => x.expired)} /><Stat title="Moves (30 days)" value={Object.values(sum.moves_30d).reduce((a, b) => a + b, 0)} />
      </Row>}
      <Card>
        <Tabs items={[
          { key: 'items', label: 'Items', children: <RecordList key={`i${k}`} cfg={RESOURCES['stock-items']} onChanged={() => setK((x) => x + 1)}
            rowActions={(r) => canMove && <Button size="small" onClick={() => { form.resetFields(); form.setFieldsValue({ type: 'Issue' }); setMove({ r }); }}>Move</Button>} /> },
          { key: 'reorder', label: `Reorder list${sum?.low_stock.length ? ` (${sum.low_stock.length})` : ''}`, children: (
            <Table rowKey="id" size="small" dataSource={sum?.low_stock || []} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Nothing below its reorder level.' }} columns={[
              { title: 'Item', dataIndex: 'name' }, { title: 'Category', dataIndex: 'category' }, { title: 'In stock', render: (_, r) => `${r.quantity} ${r.unit || ''}` },
              { title: 'Reorder level', dataIndex: 'reorder_level' }, { title: 'Suggested order', render: (_, r) => <Text strong>{r.suggested_order} {r.unit || ''}</Text> }, { title: 'Supplier', dataIndex: 'supplier', render: show }]} />) },
          { key: 'exp', label: `Expiry${sum?.expiring.length ? ` (${sum.expiring.length})` : ''}`, children: (
            <Table rowKey={(r) => `${r.id}-${r.batch}-${r.expiry}`} size="small" dataSource={sum?.expiring || []} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: 'No batch expires in the next 60 days.' }} columns={[
              { title: 'Item', dataIndex: 'name' }, { title: 'Batch', dataIndex: 'batch' }, { title: 'Expiry', dataIndex: 'expiry', render: (v, r) => <Tag color={r.expired ? 'red' : 'gold'}>{show(v)}{r.expired ? ' · expired' : ''}</Tag> },
              { title: 'Quantity', render: (_, r) => `${r.qty} ${r.unit || ''}` }]} />) },
          { key: 'moves', label: 'Movements', children: <RecordList key={`m${k}`} cfg={RESOURCES['stock-moves']} /> },
          { key: 'use', label: 'Use (30 days)', children: (
            <Row gutter={[12, 12]}>
              <Col xs={24} md={12}><Card size="small" title="Most issued"><Bars data={sum?.top_issued_30d || []} valueKey="quantity" /></Card></Col>
              <Col xs={24} md={12}><Card size="small" title="Value issued by department"><Bars data={sum?.issue_value_by_department_30d || []} valueKey="value" fmt={(v) => Number(v).toFixed(2)} /></Card></Col>
            </Row>) },
        ]} />
      </Card>
      <Modal open={!!move} title={move ? `Stock move: ${move.r.name}` : ''} onCancel={() => setMove(null)} onOk={doMove} okText="Save" confirmLoading={busy} destroyOnClose>
        {move && <Paragraph type="secondary">In stock: {move.r.quantity} {move.r.unit || ''}{move.r.tracks_expiry ? ' · batches and expiry tracked' : ''}</Paragraph>}
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="Type" extra={MOVE_HELP[mtype]} rules={[{ required: true }]}><Radio.Group optionType="button" options={opt(Object.keys(MOVE_HELP))} /></Form.Item>
          <Form.Item name="quantity" label={mtype === 'Count' ? 'Total counted' : 'Quantity'} rules={[{ required: true, message: 'Enter the quantity' }]}><InputNumber min={0} max={1e9} style={{ width: '100%' }} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="batch" label="Batch / lot"><Input maxLength={60} /></Form.Item></Col>
            <Col span={12}><Form.Item name="expiry" label="Expiry date" rules={[{ required: move?.r.tracks_expiry && ['Receive', 'Return'].includes(mtype), message: 'This item tracks expiry' }]}><DatePicker style={{ width: '100%' }} format="D MMM YYYY" /></Form.Item></Col>
          </Row>
          {mtype === 'Issue' && <Form.Item name="department" label="Issued to"><DepartmentSelect byName /></Form.Item>}
          <Form.Item name="reference" label="Reference (order, delivery note ...)"><Input maxLength={80} /></Form.Item>
          <Form.Item name="reason" label="Reason or note"><Input maxLength={300} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// ================================================================== assets
export function AssetsPage() {
  const [sum, setSum] = useState(null);
  const [k, setK] = useState(0);
  useEffect(() => { api.get(H('/assets/summary')).then((r) => setSum(r.data.data)).catch(() => {}); }, [k]);
  const a = sum?.assets; const m = sum?.medical_equipment;
  return (
    <div>
      <Card className="page-head"><Title level={3} style={{ margin: 0 }}>Assets</Title><Text type="secondary">Everything the hospital owns besides medical equipment (which has its own register under Maintenance), with book value and warranty dates.</Text></Card>
      {sum && <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
        <Stat title="Assets" value={a.count} /><Stat title="Asset book value" value={a.book_value} /><Stat title="Warranties ending (60 days)" value={a.warranty_expiring} warn={a.warranty_expiring > 0} />
        <Stat title="Medical equipment" value={m.count} /><Stat title="Equipment book value" value={m.book_value} /><Stat title="Equipment warranties ending" value={m.warranty_expiring} warn={m.warranty_expiring > 0} />
      </Row>}
      {sum && a.by_category.length > 0 && <Card size="small" title="Assets by category" style={{ marginBottom: 12 }}><Bars data={a.by_category} /></Card>}
      <Card><RecordList cfg={RESOURCES.assets} onChanged={() => setK((x) => x + 1)} /></Card>
    </div>
  );
}

// ================================================================== maintenance
export function FaultModal({ open, equipmentId, onClose, onDone }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ equipment_id: equipmentId, out_of_service: false }); } }, [open, equipmentId, form]);
  const submit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try { const r = await api.post(H('/work-orders'), { ...v, type: 'Repair' }); message.success(`Fault reported as ${r.data.data.reference}.`); onDone && onDone(); onClose(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="Report a fault" onCancel={onClose} onOk={submit} okText="Report" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="equipment_id" label="Equipment" rules={[{ required: true, message: 'Choose the equipment' }]}><RecordSelect path="/equipment" label={(r) => `${r.name}${r.asset_tag ? ` · ${r.asset_tag}` : ''}${r.location ? ` · ${r.location}` : ''}`} /></Form.Item>
        <Form.Item name="problem" label="What is wrong" rules={[{ required: true, message: 'Describe the problem' }]}><Input.TextArea autoSize={{ minRows: 3 }} maxLength={4000} /></Form.Item>
        <Form.Item name="out_of_service" label="It is not safe to use: take it out of service" valuePropName="checked"><Switch /></Form.Item>
        <Form.Item name="priority" label="Priority"><Select allowClear placeholder="Worked out for you" options={opt(['Low', 'Medium', 'High', 'Urgent'])} /></Form.Item>
      </Form>
    </Modal>
  );
}

function WorkOrderDrawer({ row, onClose, onSaved }) {
  const { me } = useSession();
  const canDo = MAINT.includes(me.role);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!row) return;
    form.resetFields();
    form.setFieldsValue({ status: row.status, assigned_to: row.assigned_to, started_at: row.started_at ? dayjs(row.started_at) : null, work_done: row.work_done,
      safety_check_passed: !!row.safety_check_passed, labour_hours: row.labour_hours, labour_cost: row.labour_cost, parts: row.parts || [] });
  }, [row, form]);
  if (!row) return null;
  const done = ['Completed', 'Cancelled'].includes(row.status);
  const save = async (complete) => {
    const v = form.getFieldsValue(true);
    const body = { ...v, version: row.version, status: complete ? 'Completed' : v.status, started_at: v.started_at ? v.started_at.format(DT) : null };
    if (row.parts_issued) delete body.parts;
    setBusy(true);
    try { const r = await api.put(H(`/work-orders/${row.id}`), body); message.success(complete ? 'Work order completed' : 'Saved'); onSaved(r.data.data); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Drawer open={!!row} onClose={onClose} width={Math.min(680, window.innerWidth)} title={<Space wrap>{row.reference}<Tag color={PRIO_COLOR[row.priority]}>{row.priority}</Tag><Tag>{row.status}</Tag></Space>}
      extra={canDo && !done && <Space><Button onClick={() => save(false)} loading={busy}>Save</Button><Button type="primary" onClick={() => save(true)} loading={busy}>Complete</Button></Space>}>
      <Descriptions size="small" column={1} bordered items={[
        { key: 1, label: 'Equipment', children: row.equipment_id ? <Link to={`/app/equipment/${row.equipment_id}`}>{row.equipment_name}</Link> : (row.asset_name || '-') },
        { key: 2, label: 'Type', children: row.type }, { key: 3, label: 'Problem', children: <span style={{ whiteSpace: 'pre-wrap' }}>{row.problem}</span> },
        { key: 4, label: 'Reported', children: `${show(row.opened_at)} · ${row.reported_by || ''}` },
        { key: 5, label: 'Out of service', children: row.out_of_service ? <Tag color="red">Yes: do not use</Tag> : 'No' },
        ...(done ? [{ key: 6, label: 'Completed', children: `${show(row.completed_at)} · ${row.completed_by || ''}` }, { key: 7, label: 'Work done', children: row.work_done },
          { key: 8, label: 'Downtime', children: row.downtime_hours != null ? `${row.downtime_hours} h` : '-' }, { key: 9, label: 'Cost', children: row.total_cost != null ? `${row.total_cost} (parts ${row.parts_cost || 0})` : '-' }] : []),
      ]} />
      {canDo && !done && (
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={12}>
            <Col xs={24} md={12}><Form.Item name="status" label="Status"><Select options={opt(['Open', 'Assigned', 'In progress', 'Waiting for parts', 'Cancelled'])} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="assigned_to" label="Assigned to"><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="started_at" label="Started"><DatePicker showTime style={{ width: '100%' }} format="D MMM YYYY HH:mm" /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="labour_hours" label="Labour hours"><InputNumber min={0} max={10000} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="labour_cost" label="Labour cost"><InputNumber min={0} max={1e9} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="work_done" label="Work done"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={4000} /></Form.Item>
          {row.out_of_service && <Form.Item name="safety_check_passed" label="Safety check passed: it can go back into use" valuePropName="checked"><Switch /></Form.Item>}
          <Form.List name="parts">{(fields, { add, remove }) => (<>
            <Text strong>Parts used (taken from stock when you complete)</Text>
            {fields.map((f) => (
              <Row gutter={8} key={f.key} style={{ marginTop: 6 }}>
                <Col flex="auto"><Form.Item name={[f.name, 'item_id']} style={{ marginBottom: 0 }} rules={[{ required: true, message: 'Choose a stock item' }]}><RecordSelect path="/stock-items" label={(r) => `${r.name} · ${r.quantity} ${r.unit || ''}`} /></Form.Item></Col>
                <Col style={{ width: 120 }}><Form.Item name={[f.name, 'quantity']} style={{ marginBottom: 0 }} rules={[{ required: true, message: 'Quantity' }]}><InputNumber min={0.001} placeholder="Qty" style={{ width: '100%' }} /></Form.Item></Col>
                <Col><Button type="text" danger icon={<DeleteOutlined />} aria-label="Remove part" onClick={() => remove(f.name)} /></Col>
              </Row>))}
            <Button size="small" icon={<PlusOutlined />} style={{ marginTop: 8 }} onClick={() => add()}>Add a part</Button></>)}
          </Form.List>
        </Form>
      )}
      {row.parts_issued && <Alert style={{ marginTop: 12 }} type="success" showIcon message={`Parts issued from stock: ${(row.parts || []).map((p) => `${p.quantity} × ${p.name}`).join(', ')}`} />}
    </Drawer>
  );
}

export function MaintenancePage() {
  const { me } = useSession();
  const canDo = MAINT.includes(me.role);
  const [sum, setSum] = useState(null);
  const [k, setK] = useState(0);
  const [fault, setFault] = useState(new URLSearchParams(window.location.search).get('fault') === '1');
  const [wo, setWo] = useState(null);
  useEffect(() => { api.get(H('/maintenance/summary')).then((r) => setSum(r.data.data)).catch(() => {}); }, [k]);
  const generate = async () => {
    try { const r = await api.post(H('/maintenance-plans/generate'), { days: 14 }); message.success(r.data.created ? `${r.data.created} work order(s) created: ${r.data.references.join(', ')}` : 'No plan is due in the next 14 days without a work order.'); setK((x) => x + 1); } catch (e) { message.error(err(e)); }
  };
  return (
    <div>
      <Card className="page-head">
        <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
          <div><Title level={3} style={{ margin: 0 }}>Equipment maintenance</Title><Text type="secondary">Plans, work orders and faults for medical equipment. Anyone can report a fault.</Text></div>
          <Space wrap>{canDo && <Button onClick={generate}>Create jobs for plans due in 14 days</Button>}<Button type="primary" icon={<ToolOutlined />} onClick={() => setFault(true)}>Report a fault</Button></Space>
        </Space>
      </Card>
      {sum && <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
        <Stat title="Planned maintenance on time" value={sum.pm_compliance_pct} suffix="%" warn={sum.pm_compliance_pct != null && sum.pm_compliance_pct < 90} />
        <Stat title="Open work orders" value={sum.open_work_orders} /><Stat title="Plans overdue" value={sum.plans_overdue.length} warn={sum.plans_overdue.length > 0} />
        <Stat title="Out of service" value={sum.out_of_service.length} warn={sum.out_of_service.length > 0} /><Stat title="Availability (12 months)" value={sum.availability_pct} suffix="%" />
        <Stat title="Mean hours to repair" value={sum.mean_hours_to_repair} />
      </Row>}
      {sum && sum.out_of_service.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Out of service: do not use"
        description={sum.out_of_service.map((e) => <div key={e.id}><Link to={`/app/equipment/${e.id}`}>{e.name}</Link>{e.location ? ` · ${e.location}` : ''}</div>)} />}
      <Card>
        <Tabs items={[
          { key: 'wo', label: 'Work orders', children: <RecordList key={`w${k}`} cfg={{ ...RESOURCES['work-orders'], write: [] }} onChanged={() => setK((x) => x + 1)}
            extraColumns={[{ title: '', key: 'p', render: (_, r) => <Space size={4}>{r.out_of_service && <Tag color="red">Out of service</Tag>}<Tag color={PRIO_COLOR[r.priority]}>{r.priority}</Tag></Space> }]}
            rowActions={(r) => <Button size="small" onClick={() => setWo(r)}>Open</Button>} /> },
          { key: 'plans', label: 'Maintenance plans', children: <RecordList key={`p${k}`} cfg={RESOURCES['maintenance-plans']} onChanged={() => setK((x) => x + 1)} /> },
          { key: 'eq', label: 'Equipment register', children: <RecordList key={`e${k}`} cfg={RESOURCES.equipment} onChanged={() => setK((x) => x + 1)} rowActions={(r) => <Link to={`/app/equipment/${r.id}`}><Button size="small">Open</Button></Link>} /> },
        ]} />
      </Card>
      <FaultModal open={fault} onClose={() => setFault(false)} onDone={() => setK((x) => x + 1)} />
      <WorkOrderDrawer row={wo} onClose={() => setWo(null)} onSaved={(r) => { setWo(r); setK((x) => x + 1); }} />
    </div>
  );
}

function printTag(canvasHolder, title, sub) {
  const c = canvasHolder?.querySelector('canvas');
  if (!c) return;
  const w = window.open('', '_blank', 'width=420,height=560');
  if (!w) { message.info('Allow pop-ups to print the label.'); return; }
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  w.document.write(`<!doctype html><title>Equipment label</title><body style="font-family:Segoe UI,Arial,sans-serif;text-align:center;padding:16px">
    <div style="border:2px solid #0b2545;border-radius:12px;padding:16px;display:inline-block"><div style="font-weight:700;font-size:18px">${esc(title)}</div>
    <div style="color:#444;margin:4px 0 10px">${esc(sub)}</div><img src="${c.toDataURL('image/png')}" width="220" height="220" alt="">
    <div style="font-size:13px;margin-top:8px">Scan to report a fault (staff sign-in)</div><div style="font-size:11px;color:#666">SafeTrack Hospital</div></div></body>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}

export function EquipmentPage() {
  const { id } = useParams();
  const loc = useLocation();
  const history = useHistory();
  const [o, setO] = useState(null);
  const [e, setE] = useState(null);
  const [k, setK] = useState(0);
  const [fault, setFault] = useState(new URLSearchParams(loc.search).get('fault') === '1');
  const [wo, setWo] = useState(null);
  const [qrRef, setQrRef] = useState(null);
  useEffect(() => { api.get(H(`/equipment/${id}/overview`)).then((r) => setO(r.data.data)).catch((x) => setE(err(x))); }, [id, k]);
  if (e) return <Alert type="error" showIcon message={e} />;
  if (!o) return <Card loading />;
  const q = o.equipment;
  const link = `${window.location.origin}/app/equipment/${q.id}?fault=1`;
  return (
    <div>
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={16}>
          <Card title={<Space wrap>{q.name}<Tag color={q.status === 'Out of service' ? 'red' : q.status === 'In service' ? 'green' : 'default'}>{q.status || 'Status not set'}</Tag>{q.risk_class && <Tag>{q.risk_class} risk</Tag>}</Space>}
            extra={<Button type="primary" icon={<ToolOutlined />} onClick={() => setFault(true)}>Report a fault</Button>}>
            {q.status === 'Out of service' && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Out of service: do not use on patients until a passed safety check returns it to service." />}
            <Descriptions size="small" column={{ xs: 1, md: 2 }} items={[
              { key: 1, label: 'Asset tag', children: show(q.asset_tag) }, { key: 2, label: 'Category', children: show(q.category) }, { key: 3, label: 'Location', children: show(q.location) },
              { key: 4, label: 'Department', children: show(q.department) }, { key: 5, label: 'Make and model', children: [q.manufacturer, q.model].filter(Boolean).join(' ') || '-' },
              { key: 6, label: 'Serial number', children: show(q.serial_number) }, { key: 7, label: 'Next maintenance', children: show(q.next_maintenance) },
              { key: 8, label: 'Calibration due', children: show(q.calibration_due) }, { key: 9, label: 'Warranty until', children: show(q.warranty_until) },
              { key: 10, label: 'Service provider', children: show(q.service_provider) }, { key: 11, label: 'Book value', children: show(q.book_value) },
            ]} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="QR tag" extra={<Button icon={<PrinterOutlined />} onClick={() => printTag(qrRef, q.name, [q.asset_tag, q.location].filter(Boolean).join(' · '))}>Print</Button>}>
            <div ref={setQrRef} style={{ display: 'flex', justifyContent: 'center' }}><QRCode value={link} size={180} /></div>
            <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 13, textAlign: 'center' }}>Stick it on the device. Staff scan it, sign in and report a fault for this device straight away.</Paragraph>
          </Card>
        </Col>
      </Row>
      <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
        <Stat title="Availability (12 months)" value={o.kpis.availability_pct} suffix="%" /><Stat title="Failures (12 months)" value={o.kpis.failures_12m} />
        <Stat title="Mean hours to repair" value={o.kpis.mean_hours_to_repair} /><Stat title="Maintenance cost (12 months)" value={o.kpis.maintenance_cost_12m} />
        <Stat title="Plans on time" value={o.pm_compliance_pct} suffix="%" /><Stat title="Jobs done (12 months)" value={o.kpis.jobs_done_12m} />
      </Row>
      <Card title="Maintenance plans" style={{ marginBottom: 12 }}>
        <Table rowKey="id" size="small" pagination={false} dataSource={o.plans} scroll={{ x: 'max-content' }} locale={{ emptyText: 'No plan yet. Add one under Maintenance > Maintenance plans.' }} columns={[
          { title: 'Task', dataIndex: 'task' }, { title: 'Type', dataIndex: 'type' }, { title: 'Every', dataIndex: 'interval_days', render: (v) => `${v} days` },
          { title: 'Last done', dataIndex: 'last_done', render: show }, { title: 'Next due', dataIndex: 'next_due', render: (v, r) => <Tag color={r.overdue ? 'red' : r.due_soon ? 'gold' : 'default'}>{show(v)}</Tag> }]} />
      </Card>
      <Card title="Work orders">
        <Table rowKey="id" size="small" dataSource={o.work_orders} scroll={{ x: 'max-content' }} pagination={{ pageSize: 10, hideOnSinglePage: true }} locale={{ emptyText: 'No work orders yet.' }} columns={[
          { title: 'Reference', dataIndex: 'reference', render: (v, r) => <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setWo(r)}>{v}</Button> },
          { title: 'Type', dataIndex: 'type' }, { title: 'Priority', dataIndex: 'priority', render: (v) => <Tag color={PRIO_COLOR[v]}>{v}</Tag> }, { title: 'Status', dataIndex: 'status' },
          { title: 'Opened', dataIndex: 'opened_at', render: show }, { title: 'Problem', dataIndex: 'problem', ellipsis: true }]} />
      </Card>
      <FaultModal open={fault} equipmentId={q.id} onClose={() => { setFault(false); if (loc.search) history.replace(loc.pathname); }} onDone={() => setK((x) => x + 1)} />
      <WorkOrderDrawer row={wo} onClose={() => setWo(null)} onSaved={(r) => { setWo(r); setK((x) => x + 1); }} />
    </div>
  );
}

// ================================================================== speak up (inside the app)
export function SpeakUpPage() {
  const [info, setInfo] = useState(null);
  useEffect(() => { api.get(H('/speak-up/link')).then((r) => setInfo(r.data.data)).catch(() => setInfo({})); }, []);
  if (!info) return <Card loading />;
  return (
    <div>
      <Card className="page-head">
        <Title level={3} style={{ margin: 0 }}>Speak up</Title>
        <Paragraph type="secondary" style={{ marginBottom: 0 }}>A safe way for anyone working here to raise a concern: patient safety, staffing, bullying, misconduct or anything else that worries you.</Paragraph>
      </Card>
      <Card style={{ margin: '12px 0' }} title="Raise a concern">
        {info.enabled ? (
          <>
            <Paragraph>The speak-up page does not use your sign-in, so you can stay anonymous. You get a case number and a secret key to follow up and talk to the guardian without giving your name.</Paragraph>
            <a href={info.link} target="_blank" rel="noopener noreferrer"><Button type="primary">Open the speak-up page</Button></a>
          </>
        ) : <Alert type="info" showIcon message="Speak up is not switched on yet for this hospital. Your administrator can switch it on." />}
      </Card>
      {info.is_guardian && <GuardianInbox />}
      {info.is_admin && <SpeakUpSettings />}
    </div>
  );
}

function GuardianInbox() {
  const [rows, setRows] = useState(null);
  const [sum, setSum] = useState(null);
  const [openId, setOpenId] = useState(null);
  const load = useCallback(() => api.get(H('/speak-up/cases')).then((r) => { setRows(r.data.data); setSum(r.data.summary); }).catch((e) => { setRows([]); message.error(err(e)); }), []);
  useEffect(() => { load(); }, [load]);
  return (
    <Card title="Concerns (guardians only)" style={{ marginBottom: 12 }} extra={<Button icon={<ReloadOutlined />} onClick={load} aria-label="Reload" />}>
      {sum && <Row gutter={[12, 12]} style={{ marginBottom: 12 }}><Stat title="Open" value={sum.open} md={8} /><Stat title="Unread" value={sum.unread} md={8} warn={sum.unread > 0} /><Stat title={`Not acknowledged in 2 days`} value={sum.ack_overdue} md={8} warn={sum.ack_overdue > 0} /></Row>}
      <Table rowKey="id" size="middle" loading={rows === null} dataSource={rows || []} scroll={{ x: 'max-content' }} pagination={{ pageSize: 20, hideOnSinglePage: true }} locale={{ emptyText: 'No concerns raised yet.' }} columns={[
        { title: 'Case', dataIndex: 'code', render: (v, r) => <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setOpenId(r.id)}>{v}</Button> },
        { title: 'About', dataIndex: 'category' }, { title: 'Status', dataIndex: 'status' }, { title: 'Raised', dataIndex: 'created_at', render: show },
        { title: '', key: 'f', render: (_, r) => <Space size={4} wrap>{r.unread && <Tag color="blue">New message</Tag>}{r.ack_overdue && <Tag color="red">Acknowledge now</Tag>}{r.patient_safety && <Tag color="orange">Patient safety</Tag>}{r.anonymous && <Tag>Anonymous</Tag>}</Space> }]} />
      <CaseDrawer id={openId} onClose={() => { setOpenId(null); load(); }} />
    </Card>
  );
}

function CaseDrawer({ id, onClose }) {
  const [c, setC] = useState(null);
  const [text, setText] = useState('');
  const [internal, setInternal] = useState(false);
  const [incForm] = Form.useForm();
  const [inc, setInc] = useState(false);
  useEffect(() => { setC(null); if (id) api.get(H(`/speak-up/cases/${id}`)).then((r) => setC(r.data.data)).catch((e) => message.error(err(e))); }, [id]);
  if (!id) return null;
  const reply = async () => {
    try { const r = await api.post(H(`/speak-up/cases/${id}/reply`), { text, internal }); setC(r.data.data); setText(''); message.success(internal ? 'Note saved' : 'Reply sent'); } catch (e) { message.error(err(e)); }
  };
  const setStatus = async (status) => { try { const r = await api.put(H(`/speak-up/cases/${id}`), { status }); setC(r.data.data); } catch (e) { message.error(err(e)); } };
  const toIncident = async () => {
    const v = await incForm.validateFields();
    try { const r = await api.post(H(`/speak-up/cases/${id}/incident`), v); message.success(`Recorded as ${r.data.data.incident.reference}`); setInc(false); setC({ ...c, incident_id: r.data.data.incident.id }); } catch (e) { message.error(err(e)); }
  };
  return (
    <Drawer open={!!id} onClose={onClose} width={Math.min(680, window.innerWidth)} title={c ? <Space>{c.code}<Tag>{c.category}</Tag></Space> : 'Concern'}
      extra={c && <Select value={c.status} style={{ width: 160 }} onChange={setStatus} options={opt(['New', 'Acknowledged', 'Investigating', 'Resolved', 'Closed'])} />}>
      {!c ? <Card loading /> : (<>
        <Descriptions size="small" column={1} bordered items={[
          { key: 1, label: 'Raised', children: show(c.created_at) }, { key: 2, label: 'Where', children: show(c.location) }, { key: 3, label: 'When', children: show(c.when) },
          { key: 4, label: 'Raised before', children: show(c.raised_before) },
          { key: 5, label: 'From', children: c.anonymous ? <Tag>Anonymous</Tag> : `${c.name || ''}${c.role ? `, ${c.role}` : ''}${c.contact ? ` · ${c.contact}` : ''}` },
        ]} />
        <Paragraph style={{ whiteSpace: 'pre-wrap', marginTop: 12 }}>{c.description}</Paragraph>
        <Space style={{ marginBottom: 12 }} wrap>
          {c.incident_id ? <Tag color="green">Recorded as an incident</Tag> : <Button onClick={() => { incForm.resetFields(); incForm.setFieldsValue({ category: 'Other', affected: 'Organisation', harm: 'No harm', incident_type: 'Incident' }); setInc(true); }}>Record as an incident</Button>}
        </Space>
        <List dataSource={c.messages} locale={{ emptyText: 'No messages yet. Acknowledge the concern within 2 days.' }} renderItem={(m) => (
          <div className={`msg msg-${m.from}`}><div className="msg-head">{m.from === 'reporter' ? 'Person who raised it' : m.from === 'guardian' ? `Guardian${m.by ? ` (${m.by})` : ''}` : `Internal note${m.by ? ` (${m.by})` : ''}`} · {show(m.at)}</div><div className="msg-body">{m.text}</div></div>)} />
        {c.status !== 'Closed' && <Card size="small" style={{ marginTop: 12 }}>
          <Input.TextArea value={text} onChange={(e) => setText(e.target.value)} autoSize={{ minRows: 3 }} maxLength={4000} placeholder={internal ? 'Internal note: only guardians see this' : 'Reply to the person who raised it'} />
          <Space style={{ marginTop: 8, justifyContent: 'space-between', width: '100%' }} wrap>
            <Space><Switch checked={internal} onChange={setInternal} /> <Text>Internal note</Text></Space>
            <Button type="primary" disabled={!text.trim()} onClick={reply}>{internal ? 'Save note' : 'Send reply'}</Button>
          </Space>
        </Card>}
        <Modal open={inc} title="Record as an incident" onCancel={() => setInc(false)} onOk={toIncident} okText="Record" destroyOnClose>
          <Paragraph type="secondary">The incident gets the concern text but not the name of the person who raised it.</Paragraph>
          <Form form={incForm} layout="vertical">
            <Form.Item name="incident_type" label="Type"><Radio.Group options={opt(['Incident', 'Near miss'])} /></Form.Item>
            <Form.Item name="category" label="Category" rules={[{ required: true }]}><Select showSearch options={opt(['Patient fall', 'Medication', 'Pressure ulcer', 'Infection', 'Diagnosis or treatment', 'Surgery or procedure', 'Equipment or device', 'Patient identification', 'Blood or transfusion', 'Maternity or neonatal', 'Self-harm', 'Violence or aggression', 'Staff injury', 'Needlestick or sharps', 'Visitor', 'Security or property', 'Fire or environment', 'Information governance', 'Other'])} /></Form.Item>
            <Form.Item name="affected" label="Who was affected"><Select options={opt(['Patient', 'Staff', 'Visitor', 'Contractor', 'Organisation'])} /></Form.Item>
            <Form.Item name="harm" label="Harm"><Select options={opt(['No harm', 'Low harm', 'Moderate harm', 'Severe harm', 'Death'])} /></Form.Item>
          </Form>
        </Modal>
      </>)}
    </Drawer>
  );
}

function SpeakUpSettings() {
  const [s, setS] = useState(null);
  const [form] = Form.useForm();
  const [qrRef, setQrRef] = useState(null);
  const load = useCallback(() => api.get(H('/speak-up/settings')).then((r) => { setS(r.data.data); form.setFieldsValue({ enabled: r.data.data.enabled, intro: r.data.data.intro, guardian_ids: r.data.data.guardians_named ? r.data.data.guardians.map((g) => g.id) : [] }); }).catch((e) => message.error(err(e))), [form]);
  useEffect(() => { load(); }, [load]);
  if (!s) return <Card loading />;
  const save = async (extra = {}) => {
    const v = form.getFieldsValue();
    try { const r = await api.put(H('/speak-up/settings'), { ...v, ...extra }); setS(r.data.data); message.success(extra.new_link ? 'New link made. Print new posters: the old link no longer works.' : 'Saved'); } catch (e) { message.error(err(e)); }
  };
  const copy = () => navigator.clipboard?.writeText(s.link).then(() => message.success('Link copied')).catch(() => message.info(s.link));
  const poster = () => {
    const c = qrRef?.querySelector('canvas');
    if (!c) return;
    const w = window.open('', '_blank', 'width=640,height=860');
    if (!w) { message.info('Allow pop-ups to print the poster.'); return; }
    w.document.write(`<!doctype html><title>Speak up poster</title><body style="font-family:Segoe UI,Arial,sans-serif;text-align:center;padding:40px;color:#0b2545">
      <div style="font-size:40px;font-weight:800">Something worrying you?</div><div style="font-size:22px;margin:12px 0 24px">Speak up safely. You can stay anonymous.</div>
      <img src="${c.toDataURL('image/png')}" width="320" height="320" alt=""><div style="font-size:18px;margin-top:20px">Scan with your phone camera to raise a concern about patient safety, staffing, bullying or anything else.</div>
      <div style="font-size:14px;color:#555;margin-top:24px">Read only by the hospital's speak-up guardians. SafeTrack Hospital</div></body>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  };
  return (
    <Card title="Speak-up settings (administrator)">
      <Row gutter={[24, 12]}>
        <Col xs={24} lg={14}>
          <Form form={form} layout="vertical">
            <Form.Item name="enabled" label="Speak-up page switched on" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="guardian_ids" label="Guardians (who reads concerns)" extra={s.guardians_named ? 'Only these people read concerns, not even the administrator unless chosen.' : 'None chosen yet: hospital administrators read concerns until you choose guardians.'}>
              <Select mode="multiple" maxCount={10} optionFilterProp="label" options={(s.staff || []).map((x) => ({ value: x.id, label: `${x.name} · ${x.role}` }))} />
            </Form.Item>
            <Form.Item name="intro" label="Message on the page (optional)"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={1500} placeholder="e.g. Our guardian replies within 2 working days." /></Form.Item>
            <Button type="primary" onClick={() => save()}>Save</Button>
          </Form>
        </Col>
        <Col xs={24} lg={10}>
          <Text strong>Link and poster</Text>
          <div ref={setQrRef} style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}><QRCode value={s.link} size={170} /></div>
          <Input readOnly value={s.link} addonAfter={<CopyOutlined onClick={copy} aria-label="Copy link" />} />
          <Space style={{ marginTop: 8 }} wrap>
            <Button icon={<PrinterOutlined />} onClick={poster} disabled={!s.enabled}>Print poster</Button>
            <Popconfirm title="Make a new link? The old link and posters stop working." onConfirm={() => save({ new_link: true })}><Button danger>New link</Button></Popconfirm>
          </Space>
          {!s.enabled && <Paragraph type="secondary" style={{ marginTop: 8 }}>Switch the page on before printing posters.</Paragraph>}
        </Col>
      </Row>
    </Card>
  );
}

// ================================================================== dashboard tiles
export function OpsTiles() {
  const { me } = useSession();
  const gov = can(me, ROLE.GOV);
  const [inc, setInc] = useState(null);
  const [mt, setMt] = useState(null);
  const [inv, setInv] = useState(null);
  useEffect(() => {
    const ok = (d, keys) => (d && typeof d === 'object' && keys.every((k) => k in d) ? d : null);    // ignore replies without the figures
    if (gov) api.get(H('/incidents/summary')).then((r) => setInc(ok(r.data.data, ['open', 'triage_overdue']))).catch(() => {});
    if (gov || MAINT.includes(me.role)) api.get(H('/maintenance/summary')).then((r) => setMt(ok(r.data.data, ['out_of_service', 'pm_compliance_pct']))).catch(() => {});
    if (gov || STOCK.includes(me.role)) api.get(H('/inventory/summary')).then((r) => setInv(ok(r.data.data, ['low_stock', 'expiring']))).catch(() => {});
  }, [gov, me.role]);
  if (!inc && !mt && !inv) return null;
  const T = ({ to, title, value, suffix, warn }) => <Col xs={12} md={6}><Link to={to}><Card size="small" hoverable className={warn ? 'stat-warn' : ''}><Statistic title={title} value={value ?? '-'} suffix={value != null ? suffix : undefined} /></Card></Link></Col>;
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
      {inc && <><T to="/app/incidents" title="Open incidents" value={inc.open} /><T to="/app/incidents" title="Incidents to triage (overdue)" value={inc.triage_overdue} warn={inc.triage_overdue > 0} /></>}
      {mt && <><T to="/app/maintenance" title="Planned maintenance on time" value={mt.pm_compliance_pct} suffix="%" warn={mt.pm_compliance_pct != null && mt.pm_compliance_pct < 90} /><T to="/app/maintenance" title="Equipment out of service" value={mt.out_of_service.length} warn={mt.out_of_service.length > 0} /></>}
      {inv && <><T to="/app/inventory" title="Stock items low" value={inv.low_stock.length} warn={inv.low_stock.length > 0} /><T to="/app/inventory" title="Batches expiring (60 days)" value={inv.expiring.length} warn={inv.expiring.some((x) => x.expired)} /></>}
    </Row>
  );
}

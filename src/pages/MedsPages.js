// Medication safety: the patient's medication administration record (MAR), the ward medication round, the report.
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Col, DatePicker, Empty, Form, Input, Modal, Radio, Row, Space, Statistic, Table, Tag, Tooltip, Typography, message } from 'antd';
import { CheckOutlined, LeftOutlined, ReloadOutlined, RightOutlined, SafetyOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { err, H } from '../lib/api';
import { useSession } from '../lib/session';
import { show } from '../components/RecordList';

const { Title, Text, Paragraph } = Typography;
const TZ = () => new Date().getTimezoneOffset();
const STATE_COLOR = { Given: 'green', 'Awaiting check': 'purple', Refused: 'orange', Held: 'gold', Missed: 'red', 'Not available': 'red', Late: 'red', Due: 'blue', Upcoming: 'default', 'Not due': 'default' };
export const ALLERGY_TAG = { override: ['red', 'Allergy override'], acknowledged: ['gold', 'Caution checked'], clear: ['green', 'Allergy check clear'] };

// record one dose (scheduled slot or PRN)
function DoseModal({ open, ctx, onClose, onDone }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const outcome = Form.useWatch('outcome', form);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ outcome: 'Given', given_at: dayjs(), dose_given: ctx?.dosage }); } }, [open, ctx, form]);
  if (!ctx) return null;
  const submit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try {
      const r = await api.post(H('/med-admin'), { patient_id: ctx.patient_id, prescription_id: ctx.prescription_id, scheduled_for: ctx.scheduled_for || null,
        outcome: v.outcome, given_at: v.given_at.format(), dose_given: v.dose_given, reason: v.reason, notes: v.notes });
      message.success(r.data.data.status === 'Awaiting check' ? 'Prepared. Give it only after another clinician confirms the second check.' : 'Dose recorded');
      onDone();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title={`${ctx.medication}${ctx.scheduled_for ? ` · ${dayjs(ctx.scheduled_for).format('HH:mm')}` : ' · as needed'}`} onCancel={onClose} onOk={submit} okText="Record" confirmLoading={busy} destroyOnClose>
      <Paragraph type="secondary">{[ctx.dosage, ctx.route].filter(Boolean).join(' · ')}{ctx.patient ? ` · ${ctx.patient}` : ''}</Paragraph>
      {ctx.is_high_alert && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="High-alert medicine: record it as prepared. Do not give it until another nurse, doctor or pharmacist has checked it in their own sign-in." />}
      {ctx.allergies?.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`Allergies: ${ctx.allergies.join(', ')}`} />}
      <Form form={form} layout="vertical">
        <Form.Item name="outcome" label="Outcome"><Radio.Group optionType="button" options={['Given', 'Refused', 'Held', 'Missed', 'Not available'].map((x) => ({ value: x, label: x }))} /></Form.Item>
        <Row gutter={12}>
          <Col span={12}><Form.Item name="given_at" label="Time" rules={[{ required: true }]}><DatePicker showTime format="D MMM HH:mm" style={{ width: '100%' }} disabledDate={(d) => d && d.isAfter(dayjs().endOf('day'))} /></Form.Item></Col>
          <Col span={12}><Form.Item name="dose_given" label="Dose given"><Input maxLength={64} /></Form.Item></Col>
        </Row>
        {outcome !== 'Given' && <Form.Item name="reason" label="Reason" rules={[{ required: true, min: 3, message: 'Give the reason' }]}><Input maxLength={300} /></Form.Item>}
        <Form.Item name="notes" label="Notes"><Input.TextArea autoSize={{ minRows: 2 }} maxLength={2000} /></Form.Item>
      </Form>
    </Modal>
  );
}

const confirmDose = (rec, done) => Modal.confirm({
  title: `Second check: ${rec.medication}`,
  content: <div><p>{[rec.dose_given || rec.dosage, rec.route].filter(Boolean).join(' · ')}</p>
    <p>Prepared by {rec.recorded_by} at {rec.prepared_at ? dayjs(rec.prepared_at).format('HH:mm') : '-'}. Check the patient, medicine, dose, route and time yourself before confirming.</p></div>,
  okText: 'Checked: give now', cancelText: 'Not yet',
  onOk: async () => { try { await api.post(H(`/med-admin/${rec.id}/confirm`), { given_at: dayjs().format() }); message.success('Second check recorded: dose given'); done(); } catch (e) { message.error(err(e)); } },
});
const awaitingText = (rec) => `Prepared by ${rec.recorded_by || ''}${rec.prepared_at ? ` at ${dayjs(rec.prepared_at).format('HH:mm')}` : ''}: a different nurse, doctor or pharmacist must check it before it is given.`;

function SlotChip({ slot, onRecord, onConfirm, canRecord, canCheck, me }) {
  const rec = slot.record;
  const tip = rec ? (slot.state === 'Awaiting check' ? awaitingText(rec) : `${rec.status} · ${rec.recorded_by || ''}${rec.given_at ? ` at ${dayjs(rec.given_at).format('HH:mm')}` : ''}${rec.second_checked_by ? ` · second check ${rec.second_checked_by}` : ''}${rec.reason ? ` · ${rec.reason}` : ''}`) : slot.state;
  const clickable = !rec && canRecord && ['Due', 'Late', 'Upcoming'].includes(slot.state);
  const confirmable = rec && slot.state === 'Awaiting check' && canCheck && rec.recorded_by_id !== me;
  return (
    <Tooltip title={tip}>
      <Tag color={STATE_COLOR[slot.state]} className={`slot ${clickable || confirmable ? 'slot-click' : ''}`}
        onClick={() => { if (clickable) onRecord(slot); else if (confirmable) onConfirm(rec); }}>
        {slot.time} {slot.state === 'Upcoming' ? '' : `· ${slot.state === 'Awaiting check' ? 'Awaiting second check' : slot.state}`}{confirmable ? ' (check now)' : ''}
      </Tag>
    </Tooltip>
  );
}

export function MarTab({ patientId }) {
  const [date, setDate] = useState(dayjs());
  const [d, setD] = useState(null);
  const [dose, setDose] = useState(null);
  const load = useCallback(() => api.get(H(`/patients/${patientId}/mar?date=${date.format('YYYY-MM-DD')}&tz=${TZ()}`)).then((r) => setD(r.data.data)).catch((e) => message.error(err(e))), [patientId, date]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Card loading bordered={false} />;
  const open = (row, slot) => setDose({ patient_id: Number(patientId), prescription_id: row.prescription.id, scheduled_for: slot?.scheduled_for, medication: row.prescription.medication,
    dosage: row.prescription.dosage, route: row.prescription.route, is_high_alert: row.prescription.is_high_alert, allergies: d.allergies });
  return (
    <div>
      <Space style={{ marginBottom: 12 }} wrap>
        <Button icon={<LeftOutlined />} onClick={() => setDate(date.subtract(1, 'day'))} aria-label="Previous day" />
        <DatePicker value={date} onChange={(v) => v && setDate(v)} allowClear={false} format="ddd D MMM YYYY" />
        <Button icon={<RightOutlined />} onClick={() => setDate(date.add(1, 'day'))} aria-label="Next day" />
        <Button onClick={() => setDate(dayjs())}>Today</Button><Button icon={<ReloadOutlined />} onClick={load} aria-label="Reload" />
      </Space>
      {d.allergies.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`Allergies: ${d.allergies.join(', ')}`} />}
      <Table rowKey={(r) => r.prescription.id} size="small" pagination={false} dataSource={d.rows} scroll={{ x: 'max-content' }} locale={{ emptyText: <Empty description="No prescriptions for this day." /> }} columns={[
        { title: 'Medicine', key: 'm', render: (_, r) => <div><Text strong>{r.prescription.medication}</Text> {r.prescription.is_high_alert && <Tag color="purple">High alert</Tag>}
          {r.prescription.status !== 'Active' && <Tag>{r.prescription.status}</Tag>}<div><Text type="secondary">{[r.prescription.dosage, r.prescription.route, r.prescription.frequency].filter(Boolean).join(' · ')}</Text></div></div> },
        { title: 'Doses', key: 's', render: (_, r) => (r.prescription.prn ? (
          <Space wrap>{r.prn_doses.map((p) => <Tag key={p.id} color={STATE_COLOR[p.status]}>{dayjs(p.given_at || p.prepared_at).format('HH:mm')} · {p.status}</Tag>)}
            {r.prn_max_reached ? <Tag color="red">Max reached: contact the prescriber</Tag>
              : d.can_record && r.prescription.status === 'Active' && <Button size="small" onClick={() => open(r, null)}>Record PRN dose</Button>}
            {r.prescription.max_doses_24h && <Text type="secondary">{r.prn_given_24h || 0} of {r.prescription.max_doses_24h} in the last 24 h</Text>}</Space>
        ) : r.slots.length ? <Space wrap>{r.slots.map((s) => <SlotChip key={s.time} slot={s} me={d.me} canRecord={d.can_record} canCheck={d.can_check} onRecord={(sl) => open(r, sl)} onConfirm={(rec) => confirmDose(rec, load)} />)}</Space>
          : <Text type="secondary">No dose times: set them on the prescription.</Text>) },
      ]} />
      <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>Click a due or late dose to record it. Doses more than an hour after their time show as late. Purple doses wait for a second check by another clinician.</Paragraph>
      <DoseModal open={!!dose} ctx={dose} onClose={() => setDose(null)} onDone={() => { setDose(null); load(); }} />
    </div>
  );
}

export function MedicationRound() {
  const { me } = useSession();
  const [d, setD] = useState(null);
  const [dose, setDose] = useState(null);
  const load = useCallback(() => api.get(H(`/medications/round?tz=${TZ()}`)).then((r) => setD(r.data.data)).catch((e) => { setD({ items: [], counts: {} }); message.error(err(e)); }), []);
  useEffect(() => { load(); const t = setInterval(load, 120000); return () => clearInterval(t); }, [load]);
  return (
    <div>
      <Card className="page-head">
        <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
          <div><Title level={3} style={{ margin: 0 }}>Medication round</Title><Text type="secondary">Doses due now, late today and waiting for a second check, across admitted patients. Updates every 2 minutes.</Text></div>
          <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
        </Space>
      </Card>
      {d && <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
        <Col xs={8}><Card size="small" className={d.counts.Late ? 'stat-warn' : ''}><Statistic title="Late (over an hour)" value={d.counts.Late || 0} /></Card></Col>
        <Col xs={8}><Card size="small"><Statistic title="Waiting for second check" value={d.counts['Awaiting check'] || 0} /></Card></Col>
        <Col xs={8}><Card size="small"><Statistic title="Due now" value={d.counts.Due || 0} /></Card></Col>
      </Row>}
      <Card>
        <Table rowKey={(i) => `${i.prescription_id}-${i.scheduled_for}`} loading={!d} dataSource={d?.items || []} size="middle" scroll={{ x: 'max-content' }} pagination={false}
          locale={{ emptyText: <Empty description="Nothing due. Well done." /> }} columns={[
            { title: 'Time', dataIndex: 'scheduled_for', render: (v) => dayjs(v).format('HH:mm') },
            { title: 'State', dataIndex: 'state', render: (v) => <Tag color={STATE_COLOR[v]}>{v}</Tag> },
            { title: 'Patient', key: 'p', render: (_, i) => <Link to={`/app/patients/${i.patient_id}`}>{i.patient}</Link> },
            { title: 'Bed', dataIndex: 'bed', render: show }, { title: 'Ward', dataIndex: 'department', render: show },
            { title: 'Medicine', key: 'm', render: (_, i) => <span><Text strong>{i.medication}</Text> {i.is_high_alert && <Tag color="purple">High alert</Tag>}<div><Text type="secondary">{[i.dosage, i.route].filter(Boolean).join(' · ')}</Text></div></span> },
            { title: '', key: 'a', render: (_, i) => (i.state === 'Awaiting check'
              ? (d.can_check && i.record?.recorded_by_id !== d.me ? <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => confirmDose(i.record, load)}>Confirm second check</Button>
                : <Text type="secondary" style={{ display: 'inline-block', maxWidth: 340, whiteSpace: 'normal' }}>{awaitingText(i.record || {})}</Text>)
              : d.can_record && <Button size="small" type="primary" onClick={() => setDose({ ...i })}>Record</Button>) },
          ]} />
      </Card>
      <DoseModal open={!!dose} ctx={dose} onClose={() => setDose(null)} onDone={() => { setDose(null); load(); }} />
      <Text type="secondary" style={{ fontSize: 12 }}>{me.role_name}</Text>
    </div>
  );
}

export function MedicationSafety() {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [e, setE] = useState(null);
  const [k, setK] = useState(0);
  const reload = () => setK((x) => x + 1);
  useEffect(() => { api.get(H(`/medications/report?days=${days}&tz=${TZ()}`)).then((r) => setD(r.data.data)).catch((x) => setE(err(x))); }, [days, k]);
  if (e) return <Alert type="error" showIcon message={e} />;
  return (
    <div>
      <Card className="page-head">
        <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
          <div><Title level={3} style={{ margin: 0 }}><SafetyOutlined /> Medication safety</Title><Text type="secondary">Doses given on time, missed and refused doses, allergy overrides and pharmacist review.</Text></div>
          <Radio.Group value={days} onChange={(x) => setDays(x.target.value)} optionType="button" options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]} />
        </Space>
      </Card>
      {!d ? <Card loading /> : (<>
        <Row gutter={[12, 12]} style={{ margin: '12px 0' }}>
          {[['Doses due', d.scheduled], ['Given on time', d.on_time_pct, '%', d.on_time_pct != null && d.on_time_pct < 90], ['Given (any time)', d.given_pct, '%'],
            ['Not recorded', d.not_recorded, null, d.not_recorded > 0], ['Missed or unavailable', d.missed + d.not_available, null, d.missed + d.not_available > 0], ['Refused', d.refused],
            ['Allergy overrides', d.overrides.filter((o) => o.status === 'override').length], ['Prescriptions not yet verified', d.unverified_active_prescriptions, null, d.unverified_active_prescriptions > 0],
            ['High-alert doses second-checked', d.high_alert_second_checked], ['Medication incidents', d.medication_incidents, null, false, '/app/incidents?category=Medication']].map(([t, v, s, w, to]) => {
            const card = <Card size="small" hoverable={!!to} className={w ? 'stat-warn' : ''}><Statistic title={to ? <span>{t} <Text type="secondary" style={{ fontSize: 12 }}>(open)</Text></span> : t} value={v ?? '-'} suffix={v != null ? s : undefined} /></Card>;
            return <Col xs={12} md={6} lg={4} key={t}>{to ? <Link to={to}>{card}</Link> : card}</Col>;
          })}
        </Row>
        <Row gutter={[12, 12]}>
          <Col xs={24}><Card size="small" title="By ward">
            <Table rowKey="name" size="small" pagination={false} dataSource={d.by_department} locale={{ emptyText: 'No doses due in this period.' }} columns={[
              { title: 'Ward', dataIndex: 'name' }, { title: 'Doses due', dataIndex: 'scheduled' },
              { title: 'Late, missed or not recorded', dataIndex: 'missed_or_late', render: (v, r) => <Text type={v ? 'danger' : undefined}>{v} ({r.scheduled ? Math.round((100 * v) / r.scheduled) : 0}%)</Text> }]} /></Card></Col>
          <Col xs={24}><Card size="small" title="Allergy overrides and checked cautions">
            <Table rowKey="id" size="small" pagination={{ pageSize: 8, hideOnSinglePage: true }} dataSource={d.overrides} scroll={{ x: 'max-content' }} locale={{ emptyText: 'None in this period.' }} columns={[
              { title: 'When', dataIndex: 'at', render: show }, { title: 'Medicine', dataIndex: 'medication', render: (v, r) => <Link to={`/app/patients/${r.patient_id}`}>{v}</Link> },
              { title: 'Type', dataIndex: 'status', render: (v) => <Tag color={ALLERGY_TAG[v]?.[0]}>{ALLERGY_TAG[v]?.[1]}</Tag> }, { title: 'By', dataIndex: 'by' },
              { title: 'Reason or what was checked', key: 'r', render: (_, r) => (r.reason ? r.reason : r.checked ? <Text type="secondary" style={{ display: 'inline-block', maxWidth: 420 }} ellipsis={{ tooltip: r.checked }}>Checked: {r.checked}</Text> : show(null)) },
              { title: 'Pharmacist', key: 'ph', render: (_, r) => (r.verified ? <Tag color="green">Verified by {r.verified_by} {dayjs(r.verified_at + 'Z').format('D MMM HH:mm')}</Tag>
                : r.pharmacist_notified_at ? <Tag color="blue">Notified {dayjs(r.pharmacist_notified_at + 'Z').format('D MMM HH:mm')}: awaiting review</Tag>
                  : <Button size="small" onClick={() => api.post(H(`/prescriptions/${r.id}/notify-pharmacist`)).then(() => { message.success('Pharmacist notified'); reload(); }).catch((x) => message.error(err(x)))}>Notify pharmacist</Button>) }]} /></Card></Col>
        </Row>
        <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>On time means given within an hour of the dose time. Figures come from the medication administration records.</Paragraph>
      </>)}
    </div>
  );
}

export function MedTile() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get(H(`/medications/round?tz=${TZ()}`)).then((r) => setD(r.data.data?.counts ? r.data.data : null)).catch(() => {}); }, []);
  if (!d) return null;
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
      <Col xs={12} md={6}><Link to="/app/medication-round"><Card size="small" hoverable className={d.counts.Late ? 'stat-warn' : ''}><Statistic title="Doses late" value={d.counts.Late || 0} /></Card></Link></Col>
      <Col xs={12} md={6}><Link to="/app/medication-round"><Card size="small" hoverable><Statistic title="Doses due now" value={d.counts.Due || 0} /></Card></Link></Col>
      <Col xs={12} md={6}><Link to="/app/medication-round"><Card size="small" hoverable><Statistic title="Waiting for second check" value={d.counts['Awaiting check'] || 0} /></Card></Link></Col>
    </Row>
  );
}

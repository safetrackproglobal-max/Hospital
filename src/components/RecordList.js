// One table + form for any record list: list, search, add, edit, history, delete (or "entered in error" for clinical
// records). Used by every records page and by the patient chart.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Drawer, Empty, Form, Input, Modal, Popconfirm, Space, Table, Tag, Timeline, Tooltip, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, HistoryOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { err, listOf, url } from '../lib/api';
import { useSession } from '../lib/session';
import { FieldItem, fromForm, toForm } from './Fields';

const { Text } = Typography;
const FLAG_TEXT = { maintenance_overdue: 'Maintenance overdue', calibration_overdue: 'Calibration overdue', overdue: 'Overdue', review_overdue: 'Review overdue', hazardous: 'Hazardous', critical: 'Critical', low_stock: 'Low stock', out_of_stock: 'Out of stock', expiring_soon: 'Expiring soon', warranty_expiring: 'Warranty ending', warranty_expired: 'Warranty ended', due_soon: 'Due soon', triage_overdue: 'Triage overdue', candour_pending: 'Candour pending' };
const FLAG_COLOR = { hazardous: 'gold', expiring_soon: 'gold', warranty_expiring: 'gold', due_soon: 'blue', warranty_expired: 'default' };
const nice = (k) => k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const show = (v) => {
  if (v === true) return <Tag color="red">Yes</Tag>;
  if (v === false) return 'No';
  if (v == null || v === '') return <Text type="secondary">-</Text>;
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T|$)/.test(v)) return dayjs(v).format(v.length > 10 ? 'D MMM YYYY HH:mm' : 'D MMM YYYY');
  if (typeof v === 'object') return <Text code>{JSON.stringify(v).slice(0, 80)}</Text>;
  const s = String(v);
  return s.length > 90 ? `${s.slice(0, 90)}…` : s;
};

export default function RecordList({ cfg, listPath, createExtra, clinical, title, onChanged, extraColumns, rowActions, autoAdd }) {
  const { me } = useSession();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(undefined);       // undefined closed, null new, row
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState(null);
  const [delRow, setDelRow] = useState(null);
  const [reason, setReason] = useState('');
  const [form] = Form.useForm();
  const canWrite = me && (cfg.write || []).includes(me.role);
  const canCreate = me && (cfg.create_roles || cfg.write || []).includes(me.role) && cfg.create;
  const path = listPath || cfg.list;

  const load = useCallback(() => {
    setError(null);
    api.get(url(path)).then((r) => setRows(listOf(r.data, cfg.listKey))).catch((e) => { setRows([]); setError(err(e)); });
  }, [path, cfg.listKey]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (autoAdd && canCreate) setEdit(null); }, [autoAdd, canCreate]);
  useEffect(() => { if (edit !== undefined) { form.resetFields(); form.setFieldsValue(edit ? toForm(cfg.fields, edit) : {}); } }, [edit, form, cfg.fields]);

  const [conflict, setConflict] = useState(null);
  const [overrideReason, setOverrideReason] = useState('');
  const send = async (body, isEdit, row) => {
    setBusy(true);
    try {
      const res = isEdit ? await api.put(url(cfg.item(row.id)), body) : await api.post(url(cfg.create), body);
      const saved = res?.data?.data || {};
      message.success(saved.pharmacist_notified_at && body.allergy_override_reason
        ? `Saved. Pharmacist notified at ${dayjs(saved.pharmacist_notified_at + 'Z').format('HH:mm')}: awaiting review.` : 'Saved');
      setEdit(undefined); setConflict(null); setOverrideReason(''); load(); onChanged && onChanged();
    } catch (e) {
      const d = e?.response?.data;
      if (cfg.conflicts && d && ['ALLERGY_CONFLICT', 'ALLERGY_CAUTION'].includes(d.code)) { setConflict({ d, body, isEdit, row }); setOverrideReason(''); }
      else message.error(err(e));
    } finally { setBusy(false); }
  };
  const save = async () => {
    const values = await form.validateFields().catch(() => null);           // the form shows what is missing
    if (!values) return;
    const body = { ...fromForm(cfg.fields, values), ...(createExtra || {}) };
    if (cfg.withHospital) body.hospital_id = me.hospital.id;
    if (edit && edit.version) body.version = edit.version;
    if (cfg.conflicts) return send(body, !!edit, edit);
    setBusy(true);
    try {
      if (edit) await api.put(url(cfg.item(edit.id)), body); else await api.post(url(cfg.create), body);
      message.success('Saved'); setEdit(undefined); load(); onChanged && onChanged();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const remove = async (row, why) => {
    try {
      const target = cfg.del ? cfg.del(row.id) : cfg.item(row.id);
      await api.delete(url(target), { data: why ? { reason: why } : undefined });
      message.success(clinical ? 'Marked as entered in error' : 'Removed'); setDelRow(null); setReason(''); load(); onChanged && onChanged();
    } catch (e) { message.error(err(e)); }
  };
  const openHistory = async (row) => {
    try { const r = await api.get(url(cfg.history(row.id))); setHist(r.data.data); } catch (e) { message.error(err(e)); }
  };

  const shown = useMemo(() => (rows || []).filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const columns = [
    ...cfg.columns.map((c) => ({ title: String((cfg.fields.find((f) => f.name === c) || {}).label || nice(c)).replace(/\s*\(e\.g\.[^)]*\)/, ''), dataIndex: c, key: c, render: (v) => show(v), ellipsis: true })),
    ...(extraColumns || []),
    ...(cfg.flags ? [{ title: '', key: 'flags', width: 190, render: (_, r) => <Space size={[4, 4]} wrap style={{ minWidth: 170 }}>{cfg.flags.filter((f) => r[f]).map((f) => <Tag key={f} color={FLAG_COLOR[f] || 'red'} style={{ marginInlineEnd: 0 }}>{FLAG_TEXT[f] || nice(f)}</Tag>)}</Space> }] : []),
    { title: '', key: 'act', width: 130, fixed: 'right', render: (_, r) => (
      <Space size={2}>
        {rowActions && rowActions(r, load)}
        {canWrite && !cfg.noEdit && cfg.item && <Tooltip title="Edit"><Button size="small" type="text" icon={<EditOutlined />} aria-label="Edit" onClick={() => setEdit(r)} /></Tooltip>}
        {cfg.history && <Tooltip title="History"><Button size="small" type="text" icon={<HistoryOutlined />} aria-label="History" onClick={() => openHistory(r)} /></Tooltip>}
        {canWrite && !cfg.noDelete && (cfg.del || cfg.item) && (clinical
          ? <Tooltip title="Entered in error"><Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label="Entered in error" onClick={() => setDelRow(r)} /></Tooltip>
          : <Popconfirm title="Remove this record?" onConfirm={() => remove(r)}><Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label="Remove" /></Popconfirm>)}
      </Space>) },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 12, width: '100%', justifyContent: 'space-between' }} wrap>
        <Space wrap>
          {title && <Text strong style={{ fontSize: 16 }}>{title}</Text>}
          <Input.Search allowClear placeholder="Search" style={{ width: 220 }} onChange={(e) => setQ(e.target.value)} />
          <Button icon={<ReloadOutlined />} onClick={load} aria-label="Reload" />
        </Space>
        {canCreate && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit(null)}>Add</Button>}
      </Space>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Table rowKey="id" size="middle" loading={rows === null} dataSource={shown} columns={columns} scroll={{ x: 'max-content' }} pagination={{ pageSize: 20, hideOnSinglePage: true }}
        locale={{ emptyText: <Empty description={canCreate ? 'Nothing here yet. Add the first record.' : 'Nothing here yet.'} /> }} />
      <Modal open={edit !== undefined} title={edit ? 'Edit record' : 'Add record'} onCancel={() => setEdit(undefined)} onOk={save} okText="Save" confirmLoading={busy} destroyOnClose width={640}>
        <Form form={form} layout="vertical" requiredMark="optional">{cfg.fields.map((f) => <FieldItem key={f.name} f={f} />)}</Form>
      </Modal>
      <Modal open={!!delRow} title="Mark as entered in error" okText="Confirm" okButtonProps={{ danger: true, disabled: reason.trim().length < 5 }}
        onCancel={() => { setDelRow(null); setReason(''); }} onOk={() => remove(delRow, reason.trim())}>
        <Alert type="info" showIcon message="Clinical records are never deleted. The record stays in the history with your reason." style={{ marginBottom: 12 }} />
        <Input.TextArea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason, e.g. wrong patient selected" maxLength={300} autoSize={{ minRows: 2 }} />
      </Modal>
      <Modal open={!!conflict} title={conflict?.d.code === 'ALLERGY_CONFLICT' ? 'Allergy conflict' : 'Check before prescribing'} onCancel={() => setConflict(null)}
        okText={conflict?.d.code === 'ALLERGY_CONFLICT' ? 'Prescribe anyway' : 'I have checked: prescribe'} cancelText="Go back and change it"
        okButtonProps={{ danger: conflict?.d.code === 'ALLERGY_CONFLICT', disabled: conflict?.d.needs === 'reason' && overrideReason.trim().length < 10, loading: busy }}
        onOk={() => send({ ...conflict.body, ...(conflict.d.needs === 'reason' ? { allergy_override_reason: overrideReason.trim() } : { caution_acknowledged: true, caution_note: overrideReason.trim() || undefined }) }, conflict.isEdit, conflict.row)}>
        {conflict && <>
          <Alert type={conflict.d.code === 'ALLERGY_CONFLICT' ? 'error' : 'warning'} showIcon message={conflict.d.error} style={{ marginBottom: 12 }} />
          {(conflict.d.matches || []).map((m, i) => <div key={i} style={{ marginBottom: 6 }}><Tag color={m.level === 'allergy' ? 'red' : 'gold'}>{m.level === 'allergy' ? 'Allergy' : 'Caution'}</Tag>
            {m.allergen && <Text strong>{m.allergen}: </Text>}<Text>{m.note}</Text></div>)}
          {conflict.d.needs === 'reason' ? <>
            <Text type="secondary">Why must it still be given? The reason, your name and the time are recorded, and the pharmacists are notified at once to review it.</Text>
            <Input.TextArea value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} autoSize={{ minRows: 2 }} maxLength={1000} style={{ marginTop: 6 }} placeholder="At least 10 characters" />
          </> : <>
            <Text type="secondary">Note for the record (optional): why it is still the right choice.</Text>
            <Input.TextArea value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} autoSize={{ minRows: 2 }} maxLength={500} style={{ marginTop: 6 }} />
          </>}
          <Text type="secondary" style={{ display: 'block', marginTop: 10, fontSize: 12 }}>This check supports clinical judgement and pharmacist review; it does not replace them.</Text>
        </>}
      </Modal>
      <Drawer open={!!hist} onClose={() => setHist(null)} title="Record history" width={Math.min(560, window.innerWidth)}>
        {hist && <Timeline items={[...hist.versions.map((v) => ({ color: 'gray', children: <div><Text strong>Version {v.version}</Text> <Text type="secondary">{show(v.changed_at)} · {v.changed_by || ''}</Text><div style={{ fontSize: 12 }}>{Object.entries(v).filter(([k]) => !['version', 'changed_at', 'changed_by', 'status'].includes(k)).map(([k, x]) => <div key={k}>{nice(k)}: {show(x)}</div>)}</div></div> })),
          { color: 'blue', children: <div><Text strong>Current (version {hist.current.version})</Text>{hist.current.entered_in_error && <Tag color="red" style={{ marginLeft: 6 }}>Entered in error: {hist.current.delete_reason}</Tag>}</div> }]} />}
      </Drawer>
    </div>
  );
}

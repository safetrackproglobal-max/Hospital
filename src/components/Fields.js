// Form fields from a resource definition, plus patient / department pickers scoped to this hospital.
import React, { useEffect, useState } from 'react';
import { DatePicker, Form, Input, InputNumber, Select, Switch } from 'antd';
import dayjs from 'dayjs';
import api, { H, listOf } from '../lib/api';

let patientCache = null;
let deptCache = null;
export const resetPickers = () => { patientCache = null; deptCache = null; };

export function PatientSelect({ value, onChange }) {
  const [opts, setOpts] = useState(patientCache || []);
  useEffect(() => {
    if (patientCache) return;
    api.get(H('/patients')).then((r) => { patientCache = listOf(r.data, 'patients').map((p) => ({ value: p.id, label: `${p.first_name || ''} ${p.last_name || ''} · ${p.mrn || ''}`.trim() })); setOpts(patientCache); }).catch(() => {});
  }, []);
  return <Select showSearch allowClear optionFilterProp="label" value={value} onChange={onChange} options={opts} placeholder="Search by name or MRN" />;
}

export function DepartmentSelect({ value, onChange, byName }) {
  const [opts, setOpts] = useState(deptCache || []);
  useEffect(() => {
    if (deptCache) return;
    api.get(H('/departments')).then((r) => { deptCache = listOf(r.data, 'departments'); setOpts(deptCache); }).catch(() => {});
  }, []);
  return <Select showSearch allowClear optionFilterProp="label" value={value} onChange={onChange}
    options={opts.map((d) => ({ value: byName ? d.name : d.id, label: d.name }))} placeholder="Choose a department" />;
}

export function RecordSelect({ value, onChange, path, label = (r) => r.name, placeholder }) {
  const [opts, setOpts] = useState([]);
  useEffect(() => { api.get(H(path)).then((r) => setOpts(listOf(r.data).map((x) => ({ value: x.id, label: label(x) })))).catch(() => {}); }, [path]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <Select showSearch allowClear optionFilterProp="label" value={value} onChange={onChange} options={opts} placeholder={placeholder || 'Choose'} />;
}

export function FieldItem({ f }) {
  const rules = [];
  if (f.required) rules.push({ required: true, message: `${f.label} is required` });
  if (f.pattern) rules.push({ pattern: f.pattern, message: `${f.label} has the wrong format` });
  if (f.max && (f.type === 'text' || f.type === 'textarea')) rules.push({ max: f.max, message: `${f.max} characters at most` });
  let input;
  switch (f.type) {
    case 'textarea': input = <Input.TextArea autoSize={{ minRows: 2, maxRows: 10 }} maxLength={f.max || 8000} />; break;
    case 'number': input = <InputNumber min={f.min} max={f.max} step={f.step || 1} style={{ width: '100%' }} />; break;
    case 'date': input = <DatePicker style={{ width: '100%' }} format="D MMM YYYY" />; break;
    case 'datetime': input = <DatePicker showTime style={{ width: '100%' }} format="D MMM YYYY HH:mm" />; break;
    case 'select': input = <Select allowClear options={f.options} showSearch optionFilterProp="label" />; break;
    case 'switch': return <Form.Item name={f.name} label={f.label} extra={f.extra} valuePropName="checked"><Switch /></Form.Item>;
    case 'patient': input = <PatientSelect />; break;
    case 'department': input = <DepartmentSelect />; break;
    case 'department_name': input = <DepartmentSelect byName />; break;
    case 'equipment': input = <RecordSelect path="/equipment" label={(r) => `${r.name}${r.asset_tag ? ` · ${r.asset_tag}` : ''}${r.location ? ` · ${r.location}` : ''}`} placeholder="Choose equipment" />; break;
    case 'asset': input = <RecordSelect path="/assets" label={(r) => `${r.name}${r.asset_tag ? ` · ${r.asset_tag}` : ''}`} placeholder="Choose an asset" />; break;
    case 'multiselect': input = <Select mode="multiple" allowClear options={f.options} optionFilterProp="label" />; break;
    case 'times': input = <Select mode="tags" allowClear tokenSeparators={[',', ' ']} placeholder="e.g. 08:00, 14:00, 20:00"
      options={['00:00', '02:00', '06:00', '07:30', '08:00', '10:00', '12:00', '12:30', '14:00', '16:00', '17:30', '18:00', '20:00', '22:00'].map((x) => ({ value: x, label: x }))} />; break;
    default: input = <Input maxLength={f.max || 250} />;
  }
  return <Form.Item name={f.name} label={f.label} extra={f.extra} rules={rules}>{input}</Form.Item>;
}

// form values <-> API values
export const toForm = (fields, row) => {
  const v = {};
  fields.forEach((f) => {
    const x = row?.[f.name];
    if (x == null) return;
    v[f.name] = (f.type === 'date' || f.type === 'datetime') ? dayjs(x) : x;
  });
  return v;
};
export const fromForm = (fields, values) => {
  const out = {};
  fields.forEach((f) => {
    if (!(f.name in values)) return;
    const x = values[f.name];
    if (x && (f.type === 'date')) out[f.name] = x.format('YYYY-MM-DD');
    else if (x && f.type === 'datetime') out[f.name] = x.format(); // with the timezone offset: stored in UTC
    else out[f.name] = x === undefined ? null : x;
  });
  return out;
};

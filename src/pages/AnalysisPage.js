// Analysis: trends and rule-based findings across incidents, deterioration, medicines, equipment, stock and speak up.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, Col, Empty, List, Radio, Row, Select, Space, Statistic, Table, Tag, Typography } from 'antd';
import { AreaChartOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { err, H } from '../lib/api';
import { Bars } from './OpsPages';

const { Title, Text, Paragraph } = Typography;
const LEVEL = { critical: ['red', 'Act now'], warning: ['orange', 'Look into it'], info: ['blue', 'Note'] };

// one-series columns with the value written above each column
function Cols({ data, valueKey, label, fmt = (v) => v, title }) {
  const vals = data.map((d) => Number(d[valueKey]) || 0);
  const max = Math.max(1, ...vals);
  return (
    <div className="months" role="img" aria-label={title}>
      {data.map((d, i) => (
        <div className="month" key={i} title={`${label(d)}: ${d[valueKey] ?? 'no data'}`}>
          <span className="month-val">{d[valueKey] == null ? '' : vals[i] ? fmt(d[valueKey]) : ''}</span>
          <div className="month-col"><div className="month-fill" style={{ height: `${(vals[i] / max) * 100}%`, opacity: d[valueKey] == null ? 0.25 : 1 }} /></div>
          <span className="month-lbl">{label(d)}</span>
        </div>
      ))}
    </div>
  );
}
const mLbl = (d) => dayjs(`${d.month}-01`).format('MMM');
const wLbl = (d) => dayjs(d.week).format('D MMM');
const K = ({ t, v, s, warn }) => <Col xs={12} md={8} lg={4}><Card size="small" className={warn ? 'stat-warn' : ''}><Statistic title={t} value={v ?? '-'} suffix={v != null ? s : undefined} /></Card></Col>;

function toCsv(d) {
  const rows = [['section', 'period', 'measure', 'value']];
  const add = (sec, list, per, keys) => list.forEach((x) => keys.forEach((k) => rows.push([sec, x[per], k, x[k] ?? ''])));
  add('incidents', d.incidents.by_month, 'month', ['incidents', 'near_misses', 'harm']);
  d.incidents.by_category.forEach((c) => rows.push(['incidents by category', `last ${d.days} days`, c.name, c.current], ['incidents by category', `previous ${d.days} days`, c.name, c.previous]));
  add('news2 5 or more', d.news2.by_week, 'week', ['sets', 'news2_5_plus', 'patients']);
  add('medicines', d.medicines.by_week, 'week', ['due', 'on_time', 'late_or_missed', 'on_time_pct']);
  add('maintenance', d.maintenance.by_month, 'month', ['opened', 'completed', 'downtime_hours']);
  add('stock', d.stock.by_month, 'month', ['issued_value', 'disposed_value']);
  add('speak up', d.speak_up.by_month, 'month', ['concerns']);
  d.findings.forEach((f) => rows.push(['findings', f.level, f.area, f.text]));
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
}

export default function AnalysisPage() {
  const [days, setDays] = useState(90);
  const [dep, setDep] = useState();
  const [d, setD] = useState(null);
  const [e, setE] = useState(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    setE(null);
    api.get(H(`/analysis?days=${days}&tz=${new Date().getTimezoneOffset()}${dep ? `&department=${encodeURIComponent(dep)}` : ''}`)).then((r) => setD(r.data.data)).catch((x) => setE(err(x)));
  }, [days, dep, k]);
  const download = () => {
    const blob = new Blob([`﻿${toCsv(d)}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `analysis-${dayjs().format('YYYY-MM-DD')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  if (e) return <Alert type="error" showIcon message={e} />;
  return (
    <div>
      <Card className="page-head">
        <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
          <div><Title level={3} style={{ margin: 0 }}><AreaChartOutlined /> Analysis</Title>
            <Text type="secondary">Trends and findings from this hospital's own records. Each finding says which rule found it.</Text></div>
          <Space wrap>
            <Radio.Group value={days} onChange={(x) => setDays(x.target.value)} optionType="button" options={[30, 90, 180, 365].map((v) => ({ value: v, label: `${v} days` }))} />
            <Select allowClear placeholder="All departments" style={{ width: 190 }} value={dep} onChange={setDep} options={(d?.departments || []).map((x) => ({ value: x, label: x }))} />
            <Button icon={<ReloadOutlined />} onClick={() => setK((x) => x + 1)} aria-label="Reload" />
            <Button icon={<DownloadOutlined />} disabled={!d} onClick={download}>CSV</Button>
          </Space>
        </Space>
      </Card>
      {!d ? <Card loading style={{ marginTop: 12 }} /> : (<>
        <Card title={`Findings (${d.findings.length})`} style={{ margin: '12px 0' }} size="small">
          {d.findings.length === 0 ? <Empty description="Nothing stands out for this period." /> : (
            <List dataSource={d.findings} renderItem={(f) => (
              <List.Item actions={f.link ? [<Link key="o" to={f.link}>Open</Link>] : []}>
                <List.Item.Meta avatar={<Tag color={LEVEL[f.level][0]}>{LEVEL[f.level][1]}</Tag>} title={<span><Text type="secondary">{f.area}: </Text>{f.text}</span>}
                  description={<Text type="secondary" style={{ fontSize: 12 }}>Rule: {f.rule}</Text>} />
              </List.Item>)} />)}
        </Card>

        <Title level={4}>Incidents</Title>
        <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
          <K t={`Incidents (${d.days} days)`} v={d.incidents.current} /><K t="Change from the period before" v={d.incidents.change_pct} s="%" warn={d.incidents.change_pct > 50} />
          <K t="Near-miss share" v={d.incidents.near_miss_pct} s="%" /><K t="Median days to close" v={d.incidents.median_days_to_close} />
          <K t="Closed within 30 days" v={d.incidents.closed_within_30d_pct} s="%" />
        </Row>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={12}><Card size="small" title="Reports per month (incidents and near misses)"><Cols data={d.incidents.by_month.map((m) => ({ ...m, total: m.incidents + m.near_misses }))} valueKey="total" label={mLbl} title="Reports per month" /></Card></Col>
          <Col xs={24} lg={12}><Card size="small" title={`By category: last ${d.days} days against the ${d.days} days before`}>
            <Table rowKey="name" size="small" pagination={false} dataSource={d.incidents.by_category} locale={{ emptyText: 'No incidents.' }} columns={[
              { title: 'Category', dataIndex: 'name', render: (v) => <Link to={`/app/incidents?category=${encodeURIComponent(v)}`}>{v}</Link> }, { title: 'Now', dataIndex: 'current' }, { title: 'Before', dataIndex: 'previous' },
              { title: 'Change', dataIndex: 'change_pct', render: (v, r) => (v == null ? (r.previous === 0 ? <Tag>new</Tag> : '-') : <Text type={v > 0 ? 'danger' : 'success'}>{v > 0 ? '+' : ''}{v}%</Text>) }]} /></Card></Col>
          <Col xs={24} md={8}><Card size="small" title="Harm"><Bars data={d.incidents.by_harm} /></Card></Col>
          <Col xs={24} md={8}><Card size="small" title="By department"><Bars data={d.incidents.by_department} /></Card></Col>
          <Col xs={24} md={8}><Card size="small" title="Contributing factors"><Bars data={d.incidents.top_factors} /></Card></Col>
        </Row>

        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={12}><Title level={4}>Deterioration</Title><Card size="small" title={`NEWS2 5 or more per week (last 4 weeks: ${d.news2.last_4_weeks}, 4 before: ${d.news2.previous_4_weeks})`}>
            <Cols data={d.news2.by_week} valueKey="news2_5_plus" label={wLbl} title="NEWS2 5 or more per week" /></Card></Col>
          <Col xs={24} lg={12}><Title level={4}>Medicines</Title><Card size="small" title="Doses given on time per week (%)">
            <Cols data={d.medicines.by_week} valueKey="on_time_pct" label={wLbl} fmt={(v) => `${Math.round(v)}`} title="Doses on time per week" />
            <Space wrap style={{ marginTop: 8 }}><Text type="secondary">Allergy overrides: {d.medicines.overrides}</Text><Text type="secondary">· Not verified after a day: {d.medicines.unverified_over_24h}</Text>
              <Link to="/app/medication-safety">Medication safety report</Link></Space></Card></Col>
        </Row>
        {d.medicines.by_department.length > 0 && <Card size="small" title="Late or missed doses by department (last 8 weeks)" style={{ marginBottom: 16 }}>
          <Bars data={d.medicines.by_department.map((x) => ({ name: x.name, count: x.late_or_missed, of: x.due }))} fmt={(v) => v} /></Card>}

        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={12}><Title level={4}>Equipment</Title><Card size="small" title={`Work orders opened per month · planned maintenance on time: ${d.maintenance.pm_compliance_pct != null ? `${d.maintenance.pm_compliance_pct}%` : 'no plans yet'}`}>
            <Cols data={d.maintenance.by_month} valueKey="opened" label={mLbl} title="Work orders per month" />
            {d.maintenance.repeat_repairs.length > 0 && <Table rowKey="id" size="small" pagination={false} style={{ marginTop: 10 }} dataSource={d.maintenance.repeat_repairs} columns={[
              { title: 'Device with repeat repairs (12 months)', dataIndex: 'name', render: (v, r) => <Link to={`/app/equipment/${r.id}`}>{v}</Link> }, { title: 'Repairs', dataIndex: 'count' }]} />}</Card></Col>
          <Col xs={24} lg={12}><Title level={4}>Stock</Title><Card size="small" title="Value issued per month">
            <Cols data={d.stock.by_month} valueKey="issued_value" label={mLbl} fmt={(v) => Math.round(v)} title="Stock value issued per month" />
            <div style={{ marginTop: 10 }}><Text strong style={{ display: 'block', marginBottom: 6 }}>Most issued by value ({d.days} days)</Text><Bars data={d.stock.top_items} valueKey="value" fmt={(v) => Number(v).toFixed(2)} /></div></Card></Col>
        </Row>

        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={12}><Title level={4}>Speak up</Title><Card size="small" title={`Concerns raised per month · not acknowledged in time: ${d.speak_up.not_acknowledged}`}>
            <Cols data={d.speak_up.by_month} valueKey="concerns" label={mLbl} title="Speak-up concerns per month" />
            <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>Counts only. The content of concerns stays with the guardians.</Paragraph></Card></Col>
          <Col xs={24} lg={12}><Title level={4}>Quality indicators</Title><Card size="small">
            <Table rowKey="name" size="small" pagination={false} dataSource={d.quality_indicators} locale={{ emptyText: <span>No quality indicators yet. <Link to="/app/r/quality-indicators">Add them</Link>.</span> }} columns={[
              { title: 'Indicator', dataIndex: 'name' }, { title: 'Now', dataIndex: 'current', render: (v, r) => (v == null ? '-' : `${v}${r.unit ? ` ${r.unit}` : ''}`) },
              { title: 'Target', dataIndex: 'target', render: (v, r) => (v == null ? '-' : `${v}${r.unit ? ` ${r.unit}` : ''}`) }, { title: 'Trend', dataIndex: 'trend', render: (v) => v || '-' }]} /></Card></Col>
        </Row>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>Worked out {dayjs(`${d.generated_at}Z`).format('D MMM YYYY HH:mm')} from the records in SafeTrack Hospital{d.department ? ` for ${d.department}` : ''}. Weeks start on Monday.</Paragraph>
      </>)}
    </div>
  );
}

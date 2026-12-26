// Screen definitions for the records pages. Each resource says where its data lives, which fields the form has and who
// may see / change it. Roles must match the backend (it enforces them too; this only hides what a role cannot use).
import { ROLE } from './session';

const ALL = ['hospital_admin', 'medical_director', 'doctor', 'nurse', 'pharmacist', 'lab_scientist', 'radiographer', 'quality_officer', 'infection_control', 'reception', 'other_staff'];
const GOV = ROLE.GOV;
const CL = ROLE.CLINICAL;
const opt = (a) => a.map((x) => (typeof x === 'string' ? { value: x, label: x } : x));

// generic records engine kinds (backend HX_KINDS): /hospital/<id>/<path>
const hx = (path, extra) => ({ list: `/${path}`, create: `/${path}`, item: (id) => `/${path}/${id}`, history: (id) => `/${path}/${id}/history`, ...extra });

export const RESOURCES = {
  // ---------------- quality & patient safety (existing modules)
  'adverse-events': {
    title: 'Adverse events', group: 'safety', read: ALL, write: GOV, create_roles: ALL, list: '/adverse-events', create: '/adverse-events', item: (id) => `/adverse-events/${id}`,
    resolve: (id) => `/adverse-events/${id}/resolve`,
    columns: ['event_number', 'type', 'severity', 'status', 'event_date', 'description'],
    fields: [
      { name: 'type', label: 'Type', type: 'select', required: true, options: opt(['Medication Error', 'Fall', 'Hospital-Acquired Infection', 'Surgical Complication', 'Pressure Injury', 'Equipment Failure', 'Diagnostic Error', 'Other']) },
      { name: 'severity', label: 'Severity', type: 'select', options: opt(['minor', 'moderate', 'major', 'severe', 'catastrophic']) },
      { name: 'patient_id', label: 'Patient (optional)', type: 'patient' },
      { name: 'department_id', label: 'Department', type: 'department' },
      { name: 'description', label: 'What happened', type: 'textarea', required: true, max: 4000 },
      { name: 'status', label: 'Status', type: 'select', options: opt(['open', 'investigating', 'resolved']) },
    ],
  },
  'safety-goals': {
    title: 'Patient safety goals', group: 'quality', read: ALL, write: GOV, list: '/safety-goals', create: '/safety-goals', item: (id) => `/safety-goals/${id}`,
    columns: ['goal_number', 'goal', 'department', 'compliance_rate', 'target_rate', 'status'],
    fields: [
      { name: 'goal', label: 'Goal', type: 'textarea', required: true, max: 500 },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'compliance_rate', label: 'Compliance (%)', type: 'number', min: 0, max: 100 },
      { name: 'target_rate', label: 'Target (%)', type: 'number', min: 0, max: 100 },
      { name: 'responsible_person', label: 'Responsible person', type: 'text' },
      { name: 'next_audit_date', label: 'Next audit', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['On track', 'At risk', 'Off track', 'Achieved']) },
    ],
  },
  'quality-indicators': {
    title: 'Quality indicators', group: 'quality', read: ALL, write: GOV, list: '/quality-indicators', create: '/quality-indicators', item: (id) => `/quality-indicators/${id}`,
    columns: ['name', 'category', 'current_value', 'target', 'benchmark', 'unit', 'trend'],
    fields: [
      { name: 'name', label: 'Indicator', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', options: opt(['Patient Safety', 'Clinical Outcomes', 'Operational Efficiency', 'Patient Experience']) },
      { name: 'current_value', label: 'Current value', type: 'number' },
      { name: 'target', label: 'Target', type: 'number' },
      { name: 'benchmark', label: 'Benchmark', type: 'number' },
      { name: 'unit', label: 'Unit', type: 'text' },
      { name: 'trend', label: 'Trend', type: 'select', options: opt([{ value: 'up', label: 'Improving' }, { value: 'down', label: 'Declining' }, { value: 'stable', label: 'Stable' }]) },
      { name: 'department', label: 'Department', type: 'text' },
    ],
  },
  accreditations: {
    title: 'Accreditations', group: 'quality', read: GOV, write: GOV, list: '/accreditations', create: '/accreditations', item: (id) => `/accreditations/${id}`,
    columns: ['standard', 'status', 'score', 'next_audit_date'],
    fields: [
      { name: 'standard', label: 'Standard', type: 'select', required: true, options: opt(['JCI', 'ISO 9001:2015', 'ISO 15189', 'CAP', 'NABH', 'National licence', 'Other']) },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Certified', 'In-Progress', 'Pending']) },
      { name: 'score', label: 'Score (0-100)', type: 'number', min: 0, max: 100 },
      { name: 'auditor', label: 'Auditor', type: 'text' },
      { name: 'next_audit_date', label: 'Next audit', type: 'date' },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  'risk-assessments': {
    title: 'Risk assessments', group: 'safety', read: ALL, write: [...GOV, 'infection_control'], list: '/risk-assessments', create: '/risk-assessments', item: (id) => `/risk-assessments/${id}`,
    columns: ['assessment_number', 'title', 'overall_risk_level', 'status', 'next_assessment_date'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'risk_level', label: 'Risk level', type: 'select', options: opt(['low', 'medium', 'high', 'extreme']) },
      { name: 'department_id', label: 'Department', type: 'department' },
      { name: 'next_assessment_date', label: 'Next review', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['draft', 'active', 'closed']) },
    ],
  },
  'infection-control': {
    title: 'Infection control', group: 'safety', read: ALL, write: [...GOV, 'infection_control'], list: '/infection-control', create: '/infection-control/reports',
    item: (id) => `/infection-control/protocols/${id}`, del: (id) => `/infection-control/reports/${id}`,
    columns: ['name', 'compliance_rate', 'last_audit_date'],
    fields: [
      { name: 'name', label: 'Protocol', type: 'text', required: true },
      { name: 'department_id', label: 'Department', type: 'department', required: true },
      { name: 'standard_precautions', label: 'Standard precautions', type: 'textarea' },
      { name: 'transmission_precautions', label: 'Transmission-based precautions', type: 'textarea' },
      { name: 'ppe_requirements', label: 'PPE', type: 'textarea' },
      { name: 'cleaning_procedures', label: 'Cleaning', type: 'textarea' },
      { name: 'compliance_rate', label: 'Compliance (%)', type: 'number', min: 0, max: 100 },
      { name: 'last_audit_date', label: 'Last audit', type: 'date' },
    ],
  },
  diseases: {
    title: 'Disease surveillance', group: 'safety', read: CL, write: [...GOV, 'infection_control', 'doctor'], list: '/disease-surveillance', create: '/diseases', item: (id) => `/diseases/${id}`,
    columns: ['disease_name', 'disease_code', 'cases', 'active_cases', 'deaths', 'status', 'severity'],
    fields: [
      { name: 'disease_name', label: 'Disease', type: 'text', required: true },
      { name: 'disease_code', label: 'Code (ICD-10)', type: 'text' },
      { name: 'category', label: 'Category', type: 'text' },
      { name: 'cases', label: 'Cases', type: 'number', min: 0 },
      { name: 'active_cases', label: 'Active', type: 'number', min: 0 },
      { name: 'recovered', label: 'Recovered', type: 'number', min: 0 },
      { name: 'deaths', label: 'Deaths', type: 'number', min: 0 },
      { name: 'status', label: 'Status', type: 'select', options: opt(['monitoring', 'outbreak', 'contained', 'closed']) },
      { name: 'severity', label: 'Severity', type: 'select', options: opt(['low', 'medium', 'high', 'critical']) },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  emergencies: {
    title: 'Emergencies', group: 'safety', read: ALL, write: ['hospital_admin', 'medical_director'], create_roles: ALL, list: '/emergencies', create: '/emergencies', del: (id) => `/emergencies/${id}`, noEdit: true,
    columns: ['emergency_number', 'title', 'type', 'severity', 'status', 'reported_date'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', required: true, options: opt(['Fire', 'Mass casualty', 'Power failure', 'Water failure', 'Flood', 'Security', 'Infectious outbreak', 'Other']) },
      { name: 'severity', label: 'Severity', type: 'select', options: opt(['low', 'medium', 'high', 'critical']) },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'injuries', label: 'Injuries', type: 'number', min: 0 },
      { name: 'fatalities', label: 'Fatalities', type: 'number', min: 0 },
      { name: 'status', label: 'Status', type: 'select', options: opt(['active', 'contained', 'resolved']) },
    ],
  },
  'emergency-plans': {
    title: 'Emergency plans', group: 'safety', read: ALL, write: GOV, list: '/emergency-preparedness', create: '/emergency-preparedness', item: (id) => `/emergency-plans/${id}`, noDelete: true,
    columns: ['plan_number', 'title', 'type', 'status'],
    fields: [
      { name: 'title', label: 'Plan', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', required: true, options: opt(['Fire', 'Mass casualty', 'Evacuation', 'Utility failure', 'Pandemic', 'Cyber attack', 'Other']) },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'severity', label: 'Severity', type: 'select', options: opt(['low', 'medium', 'high', 'critical']) },
      { name: 'status', label: 'Status', type: 'select', options: opt(['draft', 'active', 'under review']) },
    ],
  },
  competencies: {
    title: 'Staff competencies', group: 'people', read: GOV, write: GOV, list: '/competencies', create: '/competencies', item: (id) => `/competencies/${id}`,
    columns: ['competency_code', 'name', 'type', 'department', 'status', 'expiry_date'],
    fields: [
      { name: 'name', label: 'Competency', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', options: opt(['Clinical', 'Basic life support', 'Advanced life support', 'Infection control', 'Fire safety', 'Manual handling', 'Other']) },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['current', 'expiring', 'expired']) },
      { name: 'date_obtained', label: 'Obtained', type: 'date' },
      { name: 'expiry_date', label: 'Expires', type: 'date' },
      { name: 'training_provider', label: 'Provider', type: 'text' },
    ],
  },
  beds: {
    title: 'Beds', group: 'operations', read: ALL, write: ['hospital_admin', 'nurse', 'reception'], list: '/beds', listKey: 'beds', create: '@/hospital/beds', withHospital: true, item: (id) => `/beds/${id}`,
    columns: ['number', 'department', 'ward', 'status', 'patient_name'],
    fields: [
      { name: 'number', label: 'Bed number', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'department_name', required: true },
      { name: 'ward', label: 'Ward', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['available', 'occupied', 'cleaning', 'maintenance', 'reserved']) },
    ],
  },
  departments: {
    title: 'Departments', group: 'operations', read: ALL, write: ['hospital_admin'], list: '/departments', create: '@/hospital/departments', withHospital: true, item: (id) => `/departments/${id}`,
    stats: (id) => `/departments/${id}/stats`, columns: ['name', 'head_of_department', 'location', 'risk_level'],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'head_of_department', label: 'Head of department', type: 'text' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'risk_level', label: 'Risk level', type: 'select', options: opt(['low', 'medium', 'high']) },
    ],
  },
  'safety-incidents': {
    title: 'Staff safety incidents', group: 'safety', read: ALL, write: GOV, create_roles: ALL, list: '/safety-incidents', create: '/safety-incidents', item: (id) => `/safety-incidents/${id}`,
    columns: ['title', 'type', 'severity', 'status', 'date'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', options: opt(['Needlestick', 'Slip or fall', 'Violence or aggression', 'Manual handling', 'Chemical exposure', 'Other']) },
      { name: 'severity', label: 'Severity', type: 'select', options: opt(['low', 'medium', 'high', 'critical']) },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['open', 'investigating', 'closed']) },
    ],
  },
  'safety-inspections': {
    title: 'Safety inspections', group: 'safety', read: ALL, write: GOV, list: '/safety-inspections', create: '/safety-inspections', item: (id) => `/safety-inspections/${id}`,
    columns: ['title', 'type', 'department', 'status', 'date'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'text' },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'inspector', label: 'Inspector', type: 'text' },
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'findings', label: 'Findings', type: 'textarea' },
      { name: 'recommendations', label: 'Recommendations', type: 'textarea' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['scheduled', 'completed', 'actions open']) },
    ],
  },
  'lab-safety': {
    title: 'Laboratory safety', group: 'safety', read: ALL, write: [...GOV, 'lab_scientist'], list: '/lab-safety', create: '/lab-safety', item: (id) => `/lab-safety/${id}`,
    columns: ['category', 'department', 'location', 'status'],
    fields: [
      { name: 'category', label: 'Category', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'inspectionDate', label: 'Inspection date', type: 'date' },
      { name: 'findings', label: 'Findings', type: 'textarea' },
      { name: 'nextInspection', label: 'Next inspection', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['compliant', 'actions open', 'non-compliant']) },
    ],
  },

  // ---------------- records engine (new, encrypted)
  equipment: hx('equipment', {
    title: 'Medical equipment', group: 'operations', read: ALL, write: [...GOV, 'radiographer', 'lab_scientist', 'nurse'],
    columns: ['name', 'category', 'location', 'status', 'next_maintenance', 'calibration_due'], flags: ['maintenance_overdue', 'calibration_overdue'],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' },
      { name: 'manufacturer', label: 'Manufacturer', type: 'text' }, { name: 'model', label: 'Model', type: 'text' }, { name: 'serial_number', label: 'Serial number', type: 'text' },
      { name: 'location', label: 'Location', type: 'text' }, { name: 'department', label: 'Department', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['In service', 'Out of service', 'Under maintenance', 'Retired']) },
      { name: 'last_maintenance', label: 'Last maintenance', type: 'date' }, { name: 'next_maintenance', label: 'Next maintenance', type: 'date' },
      { name: 'calibration_due', label: 'Calibration due', type: 'date' },
      { name: 'asset_tag', label: 'Asset tag', extra: 'Leave empty and a tag is made for you.', type: 'text', max: 60 }, { name: 'risk_class', label: 'Risk class', type: 'select', options: opt(['High', 'Medium', 'Low']) },
      { name: 'supplier', label: 'Supplier', type: 'text' }, { name: 'purchase_date', label: 'Purchase date', type: 'date' },
      { name: 'purchase_cost', label: 'Purchase cost', type: 'number', min: 0, max: 1e10, step: 0.01 }, { name: 'expected_life_years', label: 'Expected life (years)', type: 'number', min: 1, max: 100 },
      { name: 'warranty_until', label: 'Warranty until', type: 'date' }, { name: 'service_provider', label: 'Service provider', type: 'text' },
      { name: 'service_contract_until', label: 'Service contract until', type: 'date' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
    open: (r) => `/app/equipment/${r.id}`,
  }),
  assets: hx('assets', {
    title: 'Assets', group: 'operations', hidden: true, read: ALL, write: GOV, flags: ['warranty_expiring', 'warranty_expired'],
    columns: ['asset_tag', 'name', 'category', 'location', 'status', 'custodian', 'purchase_cost', 'book_value'],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', required: true, options: opt(['IT equipment', 'Furniture', 'Vehicle', 'Building plant', 'Kitchen', 'Laundry', 'Security', 'Office', 'Other']) },
      { name: 'asset_tag', label: 'Asset tag', extra: 'Leave empty and a tag is made for you.', type: 'text', max: 60 }, { name: 'location', label: 'Location', type: 'text' },
      { name: 'department', label: 'Department', type: 'department_name' }, { name: 'custodian', label: 'Custodian', type: 'text' },
      { name: 'manufacturer', label: 'Manufacturer', type: 'text' }, { name: 'model', label: 'Model', type: 'text' }, { name: 'serial_number', label: 'Serial number', type: 'text' },
      { name: 'supplier', label: 'Supplier', type: 'text' }, { name: 'purchase_date', label: 'Purchase date', type: 'date' },
      { name: 'purchase_cost', label: 'Purchase cost', type: 'number', min: 0, max: 1e10, step: 0.01 }, { name: 'expected_life_years', label: 'Expected life (years)', type: 'number', min: 1, max: 100 },
      { name: 'warranty_until', label: 'Warranty until', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['In use', 'In store', 'Under repair', 'Disposed', 'Lost']) },
      { name: 'disposal_date', label: 'Disposal date', type: 'date' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  'stock-items': hx('stock-items', {
    title: 'Stock items', group: 'operations', hidden: true, read: ALL, write: [...GOV, 'nurse', 'pharmacist', 'lab_scientist', 'other_staff'],
    flags: ['low_stock', 'out_of_stock', 'expiring_soon'], columns: ['code', 'name', 'category', 'store', 'quantity', 'unit', 'reorder_level', 'next_expiry'],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'code', label: 'Item code', type: 'text', max: 60 },
      { name: 'category', label: 'Category', type: 'select', required: true, options: opt(['Consumables', 'PPE', 'Medicines', 'Surgical', 'Laboratory', 'Cleaning', 'Linen', 'Food', 'Office', 'Other']) },
      { name: 'unit', label: 'Unit', extra: 'box, each, ampoule ...', type: 'text', required: true, max: 30 }, { name: 'store', label: 'Store', type: 'text' },
      { name: 'reorder_level', label: 'Reorder level', type: 'number', min: 0, max: 1e9, step: 0.001 }, { name: 'reorder_quantity', label: 'Order quantity', type: 'number', min: 0, max: 1e9, step: 0.001 },
      { name: 'unit_cost', label: 'Unit cost', type: 'number', min: 0, max: 1e9, step: 0.01 }, { name: 'supplier', label: 'Supplier', type: 'text' },
      { name: 'tracks_expiry', label: 'Track batches and expiry dates', type: 'switch' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  'stock-moves': hx('stock-moves', {
    title: 'Stock moves', group: 'operations', hidden: true, read: ALL, write: [], create: null, history: undefined,
    columns: ['created_at', 'item_name', 'type', 'quantity', 'unit', 'batch', 'department', 'reference', 'balance_after', 'by'], fields: [],
  }),
  'maintenance-plans': hx('maintenance-plans', {
    title: 'Maintenance plans', group: 'operations', hidden: true, read: ALL, write: [...GOV, 'other_staff', 'radiographer', 'lab_scientist'], flags: ['overdue', 'due_soon'],
    columns: ['equipment_name', 'task', 'type', 'interval_days', 'last_done', 'next_due', 'assigned_to'],
    fields: [
      { name: 'equipment_id', label: 'Equipment', type: 'equipment', required: true }, { name: 'task', label: 'Task', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', required: true, options: opt(['Preventive maintenance', 'Calibration', 'Electrical safety test', 'Inspection', 'Software update']) },
      { name: 'interval_days', label: 'Every (days)', type: 'number', min: 1, max: 3650, required: true }, { name: 'last_done', label: 'Last done', type: 'date' },
      { name: 'next_due', label: 'Next due', extra: 'Leave empty: worked out from the last date and the interval.', type: 'date' }, { name: 'assigned_to', label: 'Done by', extra: 'Person or contractor', type: 'text' },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  'work-orders': hx('work-orders', {
    title: 'Work orders', group: 'operations', hidden: true, read: ALL, create_roles: ALL, write: [...GOV, 'other_staff', 'radiographer', 'lab_scientist'],
    columns: ['reference', 'equipment_name', 'type', 'priority', 'status', 'opened_at', 'assigned_to'],
    fields: [
      { name: 'equipment_id', label: 'Equipment', type: 'equipment' }, { name: 'asset_id', label: 'Or another asset', type: 'asset' },
      { name: 'type', label: 'Type', type: 'select', options: opt(['Repair', 'Preventive', 'Calibration', 'Safety test', 'Inspection', 'Installation', 'Other']) },
      { name: 'priority', label: 'Priority', type: 'select', options: opt(['Low', 'Medium', 'High', 'Urgent']) },
      { name: 'problem', label: 'Problem', type: 'textarea', required: true, max: 4000 },
      { name: 'out_of_service', label: 'Taken out of service (not safe to use)', type: 'switch' },
    ],
  }),
  'clinical-protocols': hx('clinical-protocols', {
    title: 'Clinical protocols', group: 'clinical', read: ALL, write: [...GOV, 'infection_control'], columns: ['name', 'category', 'version', 'status', 'review_date'], flags: ['review_overdue'],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' }, { name: 'version', label: 'Version', type: 'text' },
      { name: 'owner', label: 'Owner', type: 'text' }, { name: 'effective_date', label: 'Effective', type: 'date' }, { name: 'review_date', label: 'Review by', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Draft', 'Active', 'Under review', 'Retired']) },
      { name: 'content', label: 'Protocol', type: 'textarea', max: 20000 }, { name: 'references', label: 'References', type: 'textarea' },
    ],
  }),
  'clinical-trials': hx('clinical-trials', {
    title: 'Clinical trials', group: 'clinical', read: CL, write: [...GOV, 'doctor'], columns: ['title', 'protocol_number', 'phase', 'status', 'enrolled', 'target_enrolment'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'protocol_number', label: 'Protocol number', type: 'text' }, { name: 'sponsor', label: 'Sponsor', type: 'text' },
      { name: 'phase', label: 'Phase', type: 'select', options: opt(['Phase I', 'Phase II', 'Phase III', 'Phase IV', 'Observational']) },
      { name: 'principal_investigator', label: 'Principal investigator', type: 'text' }, { name: 'ethics_approval_ref', label: 'Ethics approval ref', type: 'text' },
      { name: 'ethics_approval_date', label: 'Ethics approval date', type: 'date' }, { name: 'start_date', label: 'Start', type: 'date' }, { name: 'end_date', label: 'End', type: 'date' },
      { name: 'target_enrolment', label: 'Target enrolment', type: 'number', min: 0 }, { name: 'enrolled', label: 'Enrolled', type: 'number', min: 0 },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Planning', 'Recruiting', 'Active', 'Suspended', 'Completed', 'Terminated']) },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  compliance: hx('compliance', {
    title: 'Compliance register', group: 'quality', read: [...GOV, 'infection_control'], write: GOV, columns: ['requirement', 'standard', 'owner', 'due_date', 'status'], flags: ['overdue'],
    fields: [
      { name: 'requirement', label: 'Requirement', type: 'text', required: true }, { name: 'standard', label: 'Standard', type: 'text' }, { name: 'category', label: 'Category', type: 'text' },
      { name: 'owner', label: 'Owner', type: 'text' }, { name: 'due_date', label: 'Due', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Compliant', 'Partially compliant', 'Non-compliant', 'Not assessed']) },
      { name: 'evidence', label: 'Evidence', type: 'textarea' }, { name: 'last_reviewed', label: 'Last reviewed', type: 'date' },
    ],
  }),
  cybersecurity: hx('cybersecurity', {
    title: 'Security controls', group: 'governance', read: GOV, write: ['hospital_admin'], columns: ['framework', 'control', 'status', 'owner', 'last_reviewed'],
    fields: [
      { name: 'framework', label: 'Framework', type: 'select', required: true, options: opt(['HIPAA Security Rule', 'ISO/IEC 27001', 'NIST CSF', 'National regulation', 'Internal policy']) },
      { name: 'control', label: 'Control', type: 'text', required: true },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Implemented', 'Partially implemented', 'Planned', 'Not applicable']) },
      { name: 'owner', label: 'Owner', type: 'text' }, { name: 'last_reviewed', label: 'Last reviewed', type: 'date' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  'security-incidents': hx('security-incidents', {
    title: 'Security incidents', group: 'governance', read: GOV, write: ALL, columns: ['title', 'category', 'status', 'patient_data_involved', 'occurred_at'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', options: opt(['Phishing', 'Lost or stolen device', 'Unauthorised access', 'Malware', 'Data sent to the wrong person', 'Other']) },
      { name: 'description', label: 'What happened', type: 'textarea', required: true }, { name: 'occurred_at', label: 'When', type: 'datetime' },
      { name: 'patient_data_involved', label: 'Patient data may be involved', type: 'switch' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Reported', 'Investigating', 'Contained', 'Closed']) }, { name: 'actions', label: 'Actions', type: 'textarea' },
    ],
  }),
  'data-standards': hx('data-standards', {
    title: 'Data standards', group: 'governance', read: ALL, write: ['hospital_admin'], columns: ['standard', 'scope', 'version', 'status'],
    fields: [
      { name: 'standard', label: 'Standard', type: 'select', required: true, options: opt(['HL7 FHIR', 'HL7 v2', 'ICD-10', 'ICD-11', 'SNOMED CT', 'LOINC', 'DICOM', 'Other']) },
      { name: 'scope', label: 'Used for', type: 'text' }, { name: 'version', label: 'Version', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['In use', 'Planned', 'Retired']) }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  feedback: hx('feedback', {
    title: 'Patient feedback', group: 'quality', read: GOV, write: ALL, columns: ['channel', 'rating', 'category', 'status', 'created_at'],
    fields: [
      { name: 'patient_id', label: 'Patient (optional)', type: 'patient' },
      { name: 'channel', label: 'Channel', type: 'select', options: opt(['In person', 'Phone', 'Email', 'Survey', 'Online', 'Other']) },
      { name: 'rating', label: 'Rating (1-5)', type: 'number', min: 1, max: 5 }, { name: 'category', label: 'Category', type: 'text' },
      { name: 'comments', label: 'Comments', type: 'textarea', required: true },
      { name: 'status', label: 'Status', type: 'select', options: opt(['New', 'Reviewing', 'Responded', 'Closed']) }, { name: 'response', label: 'Response', type: 'textarea' },
    ],
  }),
  'global-health': hx('global-health', {
    title: 'Community and global health', group: 'governance', read: ALL, write: GOV, columns: ['title', 'partner', 'country', 'status', 'beneficiaries'],
    fields: [
      { name: 'title', label: 'Programme', type: 'text', required: true }, { name: 'partner', label: 'Partner', type: 'text' }, { name: 'focus_area', label: 'Focus area', type: 'text' },
      { name: 'country', label: 'Country', type: 'text' }, { name: 'start_date', label: 'Start', type: 'date' }, { name: 'end_date', label: 'End', type: 'date' },
      { name: 'beneficiaries', label: 'People reached', type: 'number', min: 0 },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Planned', 'Active', 'Completed', 'Paused']) }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  sustainability: hx('sustainability', {
    title: 'Sustainability', group: 'governance', read: ALL, write: GOV, columns: ['metric', 'category', 'period', 'value', 'unit', 'target'],
    fields: [
      { name: 'metric', label: 'Metric', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', options: opt(['Energy', 'Water', 'Waste', 'Emissions', 'Other']) },
      { name: 'period', label: 'Month (YYYY-MM)', type: 'text', required: true, pattern: /^\d{4}-(0[1-9]|1[0-2])$/ }, { name: 'value', label: 'Value', type: 'number', required: true },
      { name: 'unit', label: 'Unit', type: 'text' }, { name: 'target', label: 'Target', type: 'number' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
  'waste-reports': hx('waste-reports', {
    title: 'Waste records', group: 'operations', read: ALL, write: CL, columns: ['date', 'waste_stream', 'quantity_kg', 'disposal_method', 'contractor'], flags: ['hazardous'],
    fields: [
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'waste_stream', label: 'Waste stream', type: 'select', required: true, options: opt(['General', 'Infectious', 'Sharps', 'Pathological', 'Pharmaceutical', 'Chemical', 'Radioactive', 'Recyclable']) },
      { name: 'quantity_kg', label: 'Quantity (kg)', type: 'number', min: 0, required: true }, { name: 'disposal_method', label: 'Disposal method', type: 'text' },
      { name: 'contractor', label: 'Contractor', type: 'text' }, { name: 'manifest_no', label: 'Manifest number', type: 'text' }, { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  }),
};

// clinical record kinds shown inside the patient chart (backend HX_KINDS, patient-linked)
export const CLINICAL = {
  notes: { title: 'Notes', list: (pid) => `/patients/${pid}/clinical-notes`, create: '/clinical-notes', item: (id) => `/clinical-notes/${id}`, history: (id) => `/clinical-notes/${id}/history`,
    write: ['doctor', 'nurse', 'medical_director'], columns: ['created_at', 'type', 'summary', 'created_by'],
    fields: [{ name: 'type', label: 'Type', type: 'select', options: opt(['progress', 'admission', 'discharge', 'consultation', 'procedure', 'nursing', 'other']) },
      { name: 'summary', label: 'Summary', type: 'text', max: 256 }, { name: 'content', label: 'Note', type: 'textarea', required: true, max: 20000 }] },
  vitals: { title: 'Vital signs', list: (pid) => `/patients/${pid}/vitals`, create: '/patients/vitals', item: (id) => `/vitals/${id}`,
    write: ['nurse', 'doctor', 'medical_director'], columns: ['created_at', 'blood_pressure', 'heart_rate', 'respiratory_rate', 'oxygen_saturation', 'temperature', 'consciousness'],
    fields: [{ name: 'respiratory_rate', label: 'Respiration (/min)', type: 'number', min: 3, max: 70 }, { name: 'oxygen_saturation', label: 'SpO2 (%)', type: 'number', min: 50, max: 100 },
      { name: 'on_oxygen', label: 'On supplemental oxygen', type: 'switch' }, { name: 'blood_pressure', label: 'Blood pressure (e.g. 120/80)', type: 'text', pattern: /^\d{2,3}\/\d{2,3}$/ },
      { name: 'heart_rate', label: 'Pulse (/min)', type: 'number', min: 20, max: 250 },
      { name: 'consciousness', label: 'Consciousness (ACVPU)', type: 'select', options: opt([{ value: 'A', label: 'Alert' }, { value: 'C', label: 'New confusion' }, { value: 'V', label: 'Voice' }, { value: 'P', label: 'Pain' }, { value: 'U', label: 'Unresponsive' }]) },
      { name: 'temperature', label: 'Temperature (°C)', type: 'number', min: 30, max: 45, step: 0.1 },
      { name: 'weight', label: 'Weight (kg)', type: 'number', min: 0.3, max: 400 }, { name: 'height', label: 'Height (cm)', type: 'number', min: 20, max: 260 },
      { name: 'notes', label: 'Notes', type: 'textarea' }] },
  labs: { title: 'Lab results', list: (pid) => `/patients/${pid}/lab-results`, create: '/lab-results', item: (id) => `/lab-results/${id}`, history: (id) => `/lab-results/${id}/history`,
    write: ['lab_scientist', 'doctor', 'medical_director'], columns: ['created_at', 'test_name', 'status', 'critical'],
    fields: [{ name: 'test_name', label: 'Test', type: 'text', required: true }, { name: 'ordered_by', label: 'Ordered by', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Pending', 'In Progress', 'Completed', 'Cancelled']) }, { name: 'critical', label: 'Critical result', type: 'switch' },
      { name: 'notes', label: 'Result and notes', type: 'textarea' }] },
  imaging: { title: 'Imaging', list: (pid) => `/patients/${pid}/imaging-studies`, create: '/imaging-studies', item: (id) => `/imaging-studies/${id}`, history: (id) => `/imaging-studies/${id}/history`,
    write: ['radiographer', 'doctor', 'medical_director'], columns: ['created_at', 'study_type', 'modality', 'status'],
    fields: [{ name: 'study_type', label: 'Study', type: 'text', required: true },
      { name: 'modality', label: 'Modality', type: 'select', options: opt(['X-ray', 'CT', 'MRI', 'Ultrasound', 'Mammography', 'Nuclear medicine', 'Fluoroscopy', 'Other']) },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Scheduled', 'In Progress', 'Completed', 'Reported', 'Cancelled']) },
      { name: 'findings', label: 'Findings', type: 'textarea' }, { name: 'impressions', label: 'Impression', type: 'textarea' }] },
  medications: { title: 'Medications', list: (pid) => `/patients/${pid}/medications`, create: '/prescriptions', item: (id) => `/prescriptions/${id}`, history: (id) => `/prescriptions/${id}/history`,
    write: ['doctor', 'medical_director', 'pharmacist'], conflicts: true, columns: ['created_at', 'medication', 'dosage', 'frequency', 'route', 'status', 'is_high_alert'],
    fields: [{ name: 'medication', label: 'Medication (generic name)', type: 'text', required: true }, { name: 'dosage', label: 'Dose', type: 'text' },
      { name: 'frequency', label: 'Frequency', type: 'text', extra: 'e.g. Once daily, BD, TDS, QDS, Every 8 hours, At night, As needed' },
      { name: 'schedule_times', label: 'Dose times', type: 'times', extra: 'Leave empty to use the usual times for the frequency.' },
      { name: 'prn', label: 'As needed (PRN)', type: 'switch' }, { name: 'max_doses_24h', label: 'PRN maximum doses in 24 hours', type: 'number', min: 1, max: 24 },
      { name: 'route', label: 'Route', type: 'select', options: opt(['Oral', 'IV', 'IM', 'SC', 'Topical', 'Inhaled', 'Rectal', 'Sublingual', 'Other']) },
      { name: 'indication', label: 'Reason for the medicine', type: 'text', max: 200 },
      { name: 'start_date', label: 'Start', type: 'datetime' }, { name: 'end_date', label: 'End', type: 'datetime' },
      { name: 'status', label: 'Status', type: 'select', options: opt(['Active', 'Completed', 'Stopped', 'On hold']) },
      { name: 'is_high_alert', label: 'High-alert medicine (each dose needs a second check)', type: 'switch' },
      { name: 'notes', label: 'Notes', type: 'textarea' }] },
  records: { title: 'History and allergies', list: (pid) => `/patients/${pid}/medical-records`, create: '/medical-records', item: (id) => `/medical-records/${id}`, history: (id) => `/medical-records/${id}/history`,
    write: ['doctor', 'nurse', 'medical_director'], columns: ['record_type', 'title', 'code', 'status', 'recorded_on'],
    fields: [{ name: 'record_type', label: 'Type', type: 'select', required: true, options: opt(['diagnosis', 'allergy', 'procedure', 'immunization', 'history', 'document', 'other']) },
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'code', label: 'Code (ICD-10 / SNOMED)', type: 'text' },
      { name: 'recorded_on', label: 'Date', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: opt(['active', 'resolved', 'inactive']) },
      { name: 'description', label: 'Details', type: 'textarea' }] },
};

export const GROUPS = [
  { key: 'clinical', label: 'Clinical' }, { key: 'safety', label: 'Patient safety' }, { key: 'quality', label: 'Quality' },
  { key: 'operations', label: 'Operations' }, { key: 'people', label: 'People' }, { key: 'governance', label: 'Governance' },
];

import type { Flag, OrderStatus, ResultRow, Role } from '@/types';

export const inr = (n = 0) => `₹${Number(n).toLocaleString('en-IN')}`;

export const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const fmtDateTime = (d?: string) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

export const timeAgo = (d: string) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return fmtDate(d);
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  receptionist: 'Receptionist',
  technician: 'Lab technician',
  doctor: 'Pathologist',
  patient: 'Patient',
};

// Order pipeline: each stage is one test tube on the status rail
export const PIPELINE: { key: OrderStatus; label: string }[] = [
  { key: 'registered', label: 'Registered' },
  { key: 'sample_collected', label: 'Sample' },
  { key: 'processing', label: 'Testing' },
  { key: 'pending_approval', label: 'Approval' },
  { key: 'approved', label: 'Ready' },
  { key: 'delivered', label: 'Delivered' },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  registered: 'Registered',
  sample_collected: 'Sample collected',
  processing: 'In testing',
  pending_approval: 'Awaiting approval',
  approved: 'Report ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const STATUS_TONE: Record<OrderStatus, string> = {
  registered: 'bg-slate-100 text-slate-700',
  sample_collected: 'bg-sky-50 text-sky',
  processing: 'bg-amber-50 text-amber',
  pending_approval: 'bg-[#EFE9F8] text-[#6B3FA0]',
  approved: 'bg-leaf-50 text-leaf',
  delivered: 'bg-teal-50 text-teal-700',
  cancelled: 'bg-blood-50 text-blood',
};

// Same rule as the server, so the technician sees the flag while typing
export function previewFlag(r: Pick<ResultRow, 'resultType' | 'refMin' | 'refMax' | 'criticalLow' | 'criticalHigh'>, value: string, manual?: Flag): Flag | undefined {
  if (!value.trim()) return undefined;
  if (r.resultType === 'text') return manual === 'abnormal' ? 'abnormal' : 'normal';
  const v = parseFloat(value.replace(/,/g, ''));
  if (Number.isNaN(v)) return undefined;
  if (r.criticalLow != null && v < r.criticalLow) return 'critical-low';
  if (r.criticalHigh != null && v > r.criticalHigh) return 'critical-high';
  if (r.refMin != null && v < r.refMin) return 'low';
  if (r.refMax != null && v > r.refMax) return 'high';
  return 'normal';
}

export const rangeText = (r: Pick<ResultRow, 'refText' | 'refMin' | 'refMax'>) => {
  if (r.refText) return r.refText;
  if (r.refMin != null && r.refMax != null) return `${r.refMin} - ${r.refMax}`;
  if (r.refMin != null) return `> ${r.refMin}`;
  if (r.refMax != null) return `< ${r.refMax}`;
  return '-';
};

export const isCritical = (f?: Flag) => f === 'critical-low' || f === 'critical-high';

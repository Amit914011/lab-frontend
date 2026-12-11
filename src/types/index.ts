export type Role = 'admin' | 'receptionist' | 'technician' | 'doctor' | 'patient';

export type OrderStatus =
  | 'registered'
  | 'sample_collected'
  | 'processing'
  | 'pending_approval'
  | 'approved'
  | 'delivered'
  | 'cancelled';

export type Flag = 'normal' | 'low' | 'high' | 'critical-low' | 'critical-high' | 'abnormal';

export interface User {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  role: Role;
  designation?: string;
  registrationNo?: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface Patient {
  _id: string;
  patientId: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email?: string;
  address?: string;
  bloodGroup?: string;
  createdAt?: string;
}

export interface Param {
  name: string;
  unit?: string;
  resultType: 'number' | 'text';
  refMin?: number;
  refMax?: number;
  refText?: string;
  criticalLow?: number;
  criticalHigh?: number;
}

export interface TestDef {
  _id: string;
  code: string;
  name: string;
  category: string;
  sampleType: string;
  price: number;
  turnaroundHours: number;
  instructions?: string;
  isActive: boolean;
  parameters: Param[];
}

export interface ResultRow extends Param {
  _id: string;
  value: string;
  flag?: Flag;
}

export interface OrderItem {
  _id: string;
  code: string;
  name: string;
  sampleType: string;
  price: number;
  results: ResultRow[];
}

export interface Attachment {
  _id: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedByName?: string;
  uploadedAt: string;
}

export interface HistoryEntry {
  status: string;
  byName?: string;
  note?: string;
  at: string;
}

export interface Order {
  _id: string;
  orderNo: string;
  patient: Patient;
  referredBy?: string;
  collectionType: 'walk-in' | 'home';
  collectionAddress?: string;
  priority: 'routine' | 'urgent';
  items: OrderItem[];
  testNames?: string[];
  sample: {
    sampleId: string;
    status: 'pending' | 'collected' | 'received' | 'rejected';
    collectedAt?: string;
    collectedByName?: string;
    receivedAt?: string;
    receivedByName?: string;
    rejectReason?: string;
  };
  status: OrderStatus;
  statusHistory: HistoryEntry[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  hasCritical: boolean;
  doctorRemarks?: string;
  approvedByName?: string;
  approvedAt?: string;
  reportNo?: string;
  deliveredAt?: string;
  attachments: Attachment[];
  createdAt: string;
}

export interface Payment {
  _id: string;
  amount: number;
  mode: string;
  reference?: string;
  receiptNo: string;
  receivedByName?: string;
  createdAt: string;
}

export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  pages: number;
}

export interface AppNotification {
  _id: string;
  title: string;
  message?: string;
  type: 'info' | 'success' | 'warning' | 'critical';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Appointment {
  _id: string;
  patient: Pick<Patient, '_id' | 'name' | 'phone' | 'patientId'>;
  date: string;
  slot?: string;
  type: 'walk-in' | 'home';
  address?: string;
  tests: string[];
  notes?: string;
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled';
}

export interface AuditEntry {
  _id: string;
  userName?: string;
  role?: string;
  action: string;
  entity?: string;
  entityId?: string;
  createdAt: string;
}

export interface DashboardStaff {
  role: Exclude<Role, 'patient'>;
  byStatus: Partial<Record<OrderStatus, number>>;
  todayOrders: number;
  todayRevenue: number;
  pendingDue: number;
  criticalPending: number;
  recent: { _id: string; orderNo: string; status: OrderStatus; priority: string; createdAt: string; hasCritical: boolean; patient: { name: string; patientId: string } }[];
  last7: { date: string; orders: number; revenue: number }[];
}

export interface DashboardPatient {
  role: 'patient';
  total: number;
  ready: number;
  inProgress: number;
  recent: { _id: string; orderNo: string; status: OrderStatus; reportNo?: string; paymentStatus: string; createdAt: string; items: { name: string }[] }[];
}

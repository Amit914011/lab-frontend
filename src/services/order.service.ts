import api from '@/api/axiosClient';
import type { NewPatient } from './patient.service';
import type { Order, Paged, Payment } from '@/types';

export interface OrderQuery {
  status?: string;
  search?: string;
  paymentStatus?: string;
  patient?: string;
  page?: number;
  limit?: number;
}

export interface CreateOrderBody {
  patientId?: string;
  patient?: NewPatient;
  testIds: string[];
  discount?: number;
  payment?: { amount: number; mode: string; reference?: string };
  referredBy?: string;
  collectionType: 'walk-in' | 'home';
  collectionAddress?: string;
  priority: 'routine' | 'urgent';
}

export interface ResultInput {
  itemId: string;
  results: { resultId: string; value: string; flag?: string }[];
}

const one = (p: Promise<{ data: { order: Order } }>) => p.then((r) => r.data.order);

export const orderService = {
  list: (params?: OrderQuery) => api.get<Paged<Order>>('/orders', { params }).then((r) => r.data),
  get: (id: string) => api.get<{ order: Order; payments: Payment[] }>(`/orders/${id}`).then((r) => r.data),
  create: (body: CreateOrderBody) => one(api.post('/orders', body)),
  remove: (id: string) => api.delete(`/orders/${id}`).then((r) => r.data),

  collectSample: (id: string) => one(api.post(`/orders/${id}/collect-sample`)),
  rejectSample: (id: string, reason: string) => one(api.post(`/orders/${id}/reject-sample`, { reason })),
  receiveSample: (id: string) => one(api.post(`/orders/${id}/receive`)),
  saveResults: (id: string, items: ResultInput[], submit: boolean) => one(api.put(`/orders/${id}/results`, { items, submit })),

  uploadFile: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return one(api.post(`/orders/${id}/attachments`, form));
  },
  removeFile: (id: string, fileId: string) => one(api.delete(`/orders/${id}/attachments/${fileId}`)),

  approve: (id: string, remarks: string) => one(api.post(`/orders/${id}/approve`, { remarks })),
  sendBack: (id: string, note: string) => one(api.post(`/orders/${id}/send-back`, { note })),
  deliver: (id: string) => one(api.post(`/orders/${id}/deliver`)),
  cancel: (id: string, reason: string) => one(api.post(`/orders/${id}/cancel`, { reason })),
  addPayment: (id: string, body: { amount: number; mode: string; reference?: string }) => one(api.post(`/orders/${id}/payments`, body)),

  // documents come back as PDF/image blobs
  fetchReport: (id: string, download: boolean) =>
    api.get<Blob>(`/orders/${id}/report`, { params: { download: download ? 1 : 0 }, responseType: 'blob' }).then((r) => r.data),
  fetchInvoice: (id: string) => api.get<Blob>(`/orders/${id}/invoice`, { responseType: 'blob' }).then((r) => r.data),
  fetchAttachment: (id: string, fileId: string) =>
    api.get<Blob>(`/orders/${id}/attachments/${fileId}`, { responseType: 'blob' }).then((r) => r.data),
};

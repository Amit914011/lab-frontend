import api from '@/api/axiosClient';
import type { Order, Paged, Patient } from '@/types';

export interface DeletePreview { orders: number; payments: number; files: number; appointments: number; loginAccount: boolean }

export type NewPatient = Pick<Patient, 'name' | 'age' | 'gender' | 'phone'> & Partial<Pick<Patient, 'email' | 'address' | 'bloodGroup'>>;

export const patientService = {
  list: (params?: { search?: string; page?: number; limit?: number }) =>
    api.get<Paged<Patient>>('/patients', { params }).then((r) => r.data),
  get: (id: string) =>
    api.get<{ patient: Patient; orders: Pick<Order, '_id' | 'orderNo' | 'status' | 'total' | 'paymentStatus' | 'createdAt' | 'reportNo'>[] }>(`/patients/${id}`).then((r) => r.data),
  deletePreview: (id: string) => api.get<DeletePreview>(`/patients/${id}/delete-preview`).then((r) => r.data),
  remove: (id: string) => api.delete(`/patients/${id}`).then((r) => r.data),
  create: (body: NewPatient) => api.post<Patient>('/patients', body).then((r) => r.data),
  update: (id: string, body: Partial<Patient>) => api.put<Patient>(`/patients/${id}`, body).then((r) => r.data),
};

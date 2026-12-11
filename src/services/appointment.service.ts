import api from '@/api/axiosClient';
import type { Appointment } from '@/types';

export interface AppointmentBody {
  patientId?: string;
  date: string;
  slot?: string;
  type: 'walk-in' | 'home';
  address?: string;
  tests?: string[];
  notes?: string;
}

export const appointmentService = {
  list: (status?: string) => api.get<{ data: Appointment[] }>('/appointments', { params: { status } }).then((r) => r.data.data),
  create: (body: AppointmentBody) => api.post<Appointment>('/appointments', body).then((r) => r.data),
  remove: (id: string) => api.delete(`/appointments/${id}`).then((r) => r.data),
  setStatus: (id: string, status: Appointment['status']) => api.patch<Appointment>(`/appointments/${id}/status`, { status }).then((r) => r.data),
};

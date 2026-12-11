import api from '@/api/axiosClient';
import type { DashboardPatient, DashboardStaff } from '@/types';

export const dashboardService = {
  summary: () => api.get<DashboardStaff | DashboardPatient>('/dashboard/summary').then((r) => r.data),
};

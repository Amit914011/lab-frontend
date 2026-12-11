import api from '@/api/axiosClient';
import type { TestDef } from '@/types';

export const testService = {
  list: (params?: { active?: boolean; search?: string }) =>
    api.get<{ data: TestDef[] }>('/tests', { params: { ...params, active: params?.active ? 'true' : undefined } }).then((r) => r.data.data),
  create: (body: Partial<TestDef>) => api.post<TestDef>('/tests', body).then((r) => r.data),
  update: (id: string, body: Partial<TestDef>) => api.put<TestDef>(`/tests/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/tests/${id}`).then((r) => r.data),
};

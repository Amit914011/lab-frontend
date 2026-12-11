import api from '@/api/axiosClient';
import type { Role, User } from '@/types';

export type UserBody = Partial<Pick<User, 'name' | 'email' | 'phone' | 'role' | 'designation' | 'registrationNo' | 'isActive'>> & { password?: string };

export const userService = {
  list: (params?: { role?: Role; search?: string }) => api.get<{ data: User[] }>('/users', { params }).then((r) => r.data.data),
  create: (body: UserBody) => api.post<User>('/users', body).then((r) => r.data),
  update: (id: string, body: UserBody) => api.put<User>(`/users/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/users/${id}`).then((r) => r.data),
};

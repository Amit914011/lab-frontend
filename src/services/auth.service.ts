import api from '@/api/axiosClient';
import type { Patient, User } from '@/types';

export const authService = {
  login: (identifier: string, password: string) =>
    api.post<{ token: string; user: User }>('/auth/login', { identifier, password }).then((r) => r.data),
  me: () => api.get<{ user: User; patient: Patient | null }>('/auth/me').then((r) => r.data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }).then((r) => r.data),
};

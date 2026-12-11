import api from '@/api/axiosClient';
import type { AuditEntry, Paged } from '@/types';

export const auditService = {
  list: (params?: { search?: string; entity?: string; page?: number }) => api.get<Paged<AuditEntry>>('/audit', { params }).then((r) => r.data),
};

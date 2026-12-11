import api from '@/api/axiosClient';

export interface VerifyResult {
  valid: boolean;
  lab?: string;
  reportNo?: string;
  patient?: string;
  tests?: string[];
  approvedAt?: string;
  approvedBy?: string;
}

export const publicService = {
  verify: (reportNo: string) => api.get<VerifyResult>(`/public/verify/${encodeURIComponent(reportNo)}`).then((r) => r.data),
};

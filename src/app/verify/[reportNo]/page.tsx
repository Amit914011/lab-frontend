'use client';

import { useEffect, useState } from 'react';
import { BadgeCheck, ShieldX } from 'lucide-react';
import { publicService, VerifyResult } from '@/services/public.service';
import { fmtDateTime } from '@/lib/utils';
import { LogoMark } from '@/components/Logo';
import { PageLoader } from '@/components/ui';

export default function VerifyPage({ params }: { params: { reportNo: string } }) {
  const [res, setRes] = useState<VerifyResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    publicService.verify(params.reportNo).then(setRes).catch((e) => setError(e.message));
  }, [params.reportNo]);

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md p-6">
        <div className="mb-5 flex items-center gap-3"><LogoMark /><p className="font-bold">Report verification</p></div>
        {!res && !error && <PageLoader />}
        {error && <p className="text-sm text-blood">{error}</p>}
        {res?.valid && (
          <>
            <div className="flex items-center gap-3 rounded-lg bg-leaf-50 p-4 text-leaf"><BadgeCheck className="h-8 w-8" /><div><p className="font-bold">This report is genuine</p><p className="text-sm">Issued and signed by {res.lab}</p></div></div>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Report no.</dt><dd className="num font-semibold">{res.reportNo}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Patient</dt><dd className="num">{res.patient}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Tests</dt><dd className="text-right">{res.tests?.join(', ')}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Approved</dt><dd>{fmtDateTime(res.approvedAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Pathologist</dt><dd>{res.approvedBy}</dd></div>
            </dl>
          </>
        )}
        {res && !res.valid && <div className="flex items-center gap-3 rounded-lg bg-blood-50 p-4 text-blood"><ShieldX className="h-8 w-8" /><div><p className="font-bold">Report not found</p><p className="text-sm">No approved report matches this number. Please contact the lab.</p></div></div>}
      </div>
    </main>
  );
}

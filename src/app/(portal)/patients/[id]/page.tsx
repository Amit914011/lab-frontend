'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FilePlus2, Trash2 } from 'lucide-react';
import { patientService } from '@/services/patient.service';
import { useAuth } from '@/context/AuthContext';
import { fmtDateTime } from '@/lib/utils';
import OrderList from '@/components/OrderList';
import { Button, Card, ErrorBox, PageLoader } from '@/components/ui';
import DeletePatientDialog from '@/components/DeletePatientDialog';
import type { Patient } from '@/types';

export default function PatientDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState('');
  const [del, setDel] = useState(false);
  const router = useRouter();

  useEffect(() => {
    patientService.get(params.id).then((r) => setPatient(r.patient)).catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <ErrorBox message={error} />;
  if (!patient) return <PageLoader />;

  return (
    <>
      <Link href="/patients" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> All patients</Link>
      <Card className="mb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{patient.name}</h1>
            <p className="num text-sm text-muted">{patient.patientId}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(user?.role === 'receptionist' || user?.role === 'admin') && (
              <Link href={`/orders/new?patient=${patient._id}`} className="btn btn-primary"><FilePlus2 className="h-4 w-4" /> New order for this patient</Link>
            )}
            {user?.role === 'admin' && <Button variant="secondary" className="text-blood" onClick={() => setDel(true)}><Trash2 className="h-4 w-4" /> Delete patient</Button>}
          </div>
        </div>
        <dl className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="label">Age / Gender</dt><dd className="capitalize">{patient.age} yrs / {patient.gender}</dd></div>
          <div><dt className="label">Mobile</dt><dd className="num">{patient.phone}</dd></div>
          <div><dt className="label">Email</dt><dd>{patient.email || '-'}</dd></div>
          <div><dt className="label">Registered</dt><dd>{fmtDateTime(patient.createdAt)}</dd></div>
          {patient.address && <div className="sm:col-span-2 lg:col-span-4"><dt className="label">Address</dt><dd>{patient.address}</dd></div>}
        </dl>
      </Card>
      <DeletePatientDialog patient={del ? patient : null} onClose={() => setDel(false)} onDeleted={() => router.replace('/patients')} />
      <h2 className="mb-3 text-lg font-bold">Order history</h2>
      <OrderList patientId={patient._id} emptyTitle="No orders yet" emptyText="Orders for this patient will be listed here." />
    </>
  );
}

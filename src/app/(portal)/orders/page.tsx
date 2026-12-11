'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FilePlus2 } from 'lucide-react';
import OrderList from '@/components/OrderList';
import { PageHeader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

function Inner() {
  const { user } = useAuth();
  const params = useSearchParams();
  const isPatient = user?.role === 'patient';
  const canCreate = user?.role === 'receptionist' || user?.role === 'admin';
  return (
    <>
      <PageHeader
        title={isPatient ? 'My reports' : 'All orders'}
        subtitle={isPatient ? 'Your lab orders and reports. Ready reports can be downloaded here.' : 'Search any order, see where it is in the lab, and open it.'}
        actions={canCreate && <Link href="/orders/new" className="btn btn-primary"><FilePlus2 className="h-4 w-4" /> New registration</Link>}
      />
      <OrderList initialStatus={params.get('status') || ''} emptyTitle={isPatient ? 'No reports yet' : 'No orders found'} emptyText={isPatient ? 'Once the lab registers your tests, they will show up here with live progress.' : undefined} />
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}

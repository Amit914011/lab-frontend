'use client';

import { notFound } from 'next/navigation';
import OrderList from '@/components/OrderList';
import { PageHeader } from '@/components/ui';
import type { OrderStatus } from '@/types';

const QUEUES: Record<string, { title: string; subtitle: string; statuses: OrderStatus[]; empty: string }> = {
  collection: {
    title: 'Sample collection',
    subtitle: 'Registered orders waiting for the sample to be collected.',
    statuses: ['registered'],
    empty: 'No sample is waiting for collection.',
  },
  lab: {
    title: 'Lab work queue',
    subtitle: 'Samples to receive and orders in testing. Open an order to enter results.',
    statuses: ['sample_collected', 'processing'],
    empty: 'Nothing waiting in the lab right now.',
  },
  approval: {
    title: 'Pending approval',
    subtitle: 'Reports submitted by the lab that need a pathologist to verify and sign.',
    statuses: ['pending_approval'],
    empty: 'No report is waiting for approval.',
  },
  ready: {
    title: 'Reports ready',
    subtitle: 'Approved reports waiting to be printed and handed over to the patient.',
    statuses: ['approved'],
    empty: 'No report is waiting to be handed over.',
  },
};

export default function QueuePage({ params }: { params: { name: string } }) {
  const q = QUEUES[params.name];
  if (!q) notFound();
  return (
    <>
      <PageHeader title={q.title} subtitle={q.subtitle} />
      <OrderList key={params.name} statuses={q.statuses} quick showFilters={false} emptyTitle={q.empty} />
    </>
  );
}

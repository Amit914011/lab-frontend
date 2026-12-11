'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText } from 'lucide-react';
import clsx from 'clsx';
import { dashboardService } from '@/services/dashboard.service';
import { orderService } from '@/services/order.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { useRealtime } from '@/hooks/useRealtime';
import { openBlob } from '@/lib/files';
import { fmtDateTime, inr, PIPELINE, STATUS_LABEL } from '@/lib/utils';
import StatusRail from '@/components/StatusRail';
import { Badge, Card, ErrorBox, PageHeader, PageLoader, StatCard, StatusBadge } from '@/components/ui';
import type { DashboardPatient, DashboardStaff, OrderStatus } from '@/types';

const QUEUE_LINK: Partial<Record<OrderStatus, string>> = {
  registered: '/queue/collection',
  sample_collected: '/queue/lab',
  processing: '/queue/lab',
  pending_approval: '/queue/approval',
  approved: '/queue/ready',
  delivered: '/orders?status=delivered',
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Focus({ label, value, href, tone, note }: { label: string; value: number; href: string; tone: string; note?: string }) {
  return (
    <Link href={href} data-reveal className={clsx('group flex items-center justify-between rounded-2xl p-5 text-white shadow-[0_16px_34px_-16px_rgba(11,43,60,0.7)] transition-shadow hover:shadow-[0_22px_40px_-16px_rgba(11,43,60,0.8)]', tone)}>
      <div>
        <p className="text-sm font-medium text-white/80">{label}</p>
        <p className="num mt-1 text-4xl font-semibold">{value}</p>
        {note && <p className="mt-1 text-xs text-white/80">{note}</p>}
      </div>
      <ArrowRight className="h-6 w-6 text-white/70 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function Staff({ d, role }: { d: DashboardStaff; role: string }) {
  const c = (s: OrderStatus) => d.byStatus[s] || 0;
  const max = Math.max(1, ...d.last7.map((x) => x.orders));
  const focus =
    role === 'receptionist'
      ? [
          { label: 'Waiting for sample collection', value: c('registered'), href: '/queue/collection', tone: 'bg-ink' },
          { label: 'Reports ready to hand over', value: c('approved'), href: '/queue/ready', tone: 'bg-teal' },
        ]
      : role === 'technician'
      ? [
          { label: 'Samples to receive', value: c('sample_collected'), href: '/queue/lab', tone: 'bg-ink' },
          { label: 'In testing, results pending', value: c('processing'), href: '/queue/lab', tone: 'bg-teal' },
        ]
      : role === 'doctor'
      ? [
          { label: 'Waiting for your approval', value: c('pending_approval'), href: '/queue/approval', tone: 'bg-ink', note: d.criticalPending ? `${d.criticalPending} with critical values` : undefined },
          { label: 'Reports approved, not yet delivered', value: c('approved'), href: '/orders?status=approved', tone: 'bg-teal' },
        ]
      : [
          { label: 'Waiting for approval', value: c('pending_approval'), href: '/queue/approval', tone: 'bg-ink' },
          { label: 'Reports ready to hand over', value: c('approved'), href: '/queue/ready', tone: 'bg-teal' },
        ];

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">{focus.map((f) => <Focus key={f.label} {...f} />)}</div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders today" value={d.todayOrders} />
        {role !== 'technician' && <StatCard label="Collected today" value={inr(d.todayRevenue)} tone="sky" />}
        {(role === 'admin' || role === 'receptionist') && <StatCard label="Pending dues" value={inr(d.pendingDue)} tone="amber" />}
        <StatCard label="Critical, awaiting approval" value={d.criticalPending} tone={d.criticalPending ? 'red' : 'teal'} hint={d.criticalPending ? 'Needs urgent review' : 'None right now'} />
      </div>

      <Card title="Lab floor" className="mt-4" action={<span className="text-xs text-muted">Orders at each stage</span>}>
        <ol className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {PIPELINE.map((p) => {
            const n = c(p.key);
            return (
              <li key={p.key}>
                <Link href={QUEUE_LINK[p.key] || '/orders'} className="flex flex-col items-center rounded-lg p-3 text-center hover:bg-teal-50">
                  <span className="relative mb-2 block h-14 w-7 overflow-hidden rounded-b-full rounded-t-[3px] border-2 border-ink/25 bg-white">
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-teal to-[#4FD6CE] transition-all duration-700" style={{ height: `${Math.min(100, 12 + n * 12)}%` }} />
                  </span>
                  <span className="num text-xl font-semibold">{n}</span>
                  <span className="text-xs text-muted">{p.label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card title="Orders in the last 7 days">
          <div className="flex items-end gap-2 sm:gap-3">
            {d.last7.map((x, i) => (
              <div key={x.date} className="flex flex-1 flex-col items-center gap-1.5" title={`${x.orders} orders, ${inr(x.revenue)} collected`}>
                <span className="num text-xs font-semibold">{x.orders}</span>
                <div className="flex h-36 w-full items-end">
                  <div className="bar-grow w-full rounded-t-lg bg-gradient-to-t from-teal to-[#4FD6CE]" style={{ height: `${Math.max((x.orders / max) * 100, x.orders ? 6 : 2)}%`, opacity: x.orders ? 1 : 0.25, animationDelay: `${300 + i * 80}ms` }} />
                </div>
                <span className="text-[11px] text-muted">{new Date(`${x.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Latest orders" action={<Link href="/orders" className="text-xs font-semibold text-teal hover:underline">See all</Link>} bodyClass="p-0">
          <ul>
            {d.recent.map((o) => (
              <li key={o._id}>
                <Link href={`/orders/${o._id}`} className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-0 hover:bg-teal-50/60">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{o.patient?.name}</p>
                    <p className="num text-xs text-muted">{o.orderNo} · {fmtDateTime(o.createdAt)}</p>
                  </div>
                  {o.hasCritical && o.status === 'pending_approval' && <Badge tone="red">Critical</Badge>}
                  <StatusBadge status={o.status} />
                </Link>
              </li>
            ))}
            {d.recent.length === 0 && <li className="p-6 text-center text-sm text-muted">No orders yet.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}

function PatientView({ d }: { d: DashboardPatient }) {
  const flash = useFlash();
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total orders" value={d.total} />
        <StatCard label="In progress" value={d.inProgress} tone="amber" />
        <StatCard label="Reports ready" value={d.ready} tone="sky" />
      </div>
      <Card title="Recent reports" className="mt-4" action={<Link href="/orders" className="text-xs font-semibold text-teal hover:underline">See all</Link>} bodyClass="p-0">
        {d.recent.length === 0 && <p className="p-8 text-center text-sm text-muted">No reports yet. When the lab registers your tests they will show up here.</p>}
        <ul>
          {d.recent.map((o) => (
            <li key={o._id} className="flex flex-wrap items-center gap-4 border-b border-line/60 px-4 py-4 last:border-0">
              <div className="min-w-[200px] flex-1">
                <Link href={`/orders/${o._id}`} className="num text-sm font-semibold text-teal-700 hover:underline">{o.orderNo}</Link>
                <p className="truncate text-sm">{o.items.map((i) => i.name).join(', ')}</p>
                <p className="text-xs text-muted">{fmtDateTime(o.createdAt)}</p>
              </div>
              <div>
                <StatusRail status={o.status} compact />
                <p className="mt-1 text-xs text-muted">{STATUS_LABEL[o.status]}</p>
              </div>
              {['approved', 'delivered'].includes(o.status) && (
                <button className="btn btn-primary btn-sm" onClick={() => openBlob(() => orderService.fetchReport(o._id, false)).catch((e) => flash.fail(e.message))}>
                  <FileText className="h-3.5 w-3.5" /> View report
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardStaff | DashboardPatient | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await dashboardService.summary());
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['order:created', 'order:updated', 'payment:created'], load);

  return (
    <>
      <PageHeader title={`${greeting()}, ${user?.name.split(' ')[0]}`} subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
      {error && <ErrorBox message={error} retry={load} />}
      {!data && !error && <PageLoader />}
      {data && (data.role === 'patient' ? <PatientView d={data} /> : <Staff d={data} role={user!.role} />)}
    </>
  );
}

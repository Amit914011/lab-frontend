'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileText, Search, Trash2, Zap } from 'lucide-react';
import { orderService } from '@/services/order.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { useRealtime } from '@/hooks/useRealtime';
import { openBlob } from '@/lib/files';
import { fmtDateTime, inr, PIPELINE, STATUS_LABEL } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types';
import StatusRail from './StatusRail';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorBox, PayBadge, Pagination, Spinner } from './ui';

interface Props {
  statuses?: OrderStatus[];
  initialStatus?: string;
  showFilters?: boolean;
  quick?: boolean;
  patientId?: string;
  emptyTitle?: string;
  emptyText?: string;
}

export default function OrderList({ statuses, initialStatus = '', showFilters = true, quick, patientId, emptyTitle = 'No orders found', emptyText }: Props) {
  const { user } = useAuth();
  const flash = useFlash();
  const router = useRouter();
  const [rows, setRows] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [status, setStatus] = useState(initialStatus);
  const [pay, setPay] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [toDelete, setToDelete] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const statusKey = statuses?.join(',') || '';
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await orderService.list({
          status: status || statusKey || undefined,
          search: debounced || undefined,
          paymentStatus: pay || undefined,
          patient: patientId,
          page,
          limit: 12,
        });
        setRows(res.data);
        setPages(res.pages);
        setTotal(res.total);
        setError('');
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [status, statusKey, debounced, pay, patientId, page]
  );

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['order:created', 'order:updated', 'payment:created'], () => load(true));

  const act = async (e: React.MouseEvent, id: string, fn: () => Promise<unknown>, okText: string) => {
    e.stopPropagation();
    setBusyId(id);
    try {
      await fn();
      flash.ok(okText);
      load(true);
    } catch (err) {
      flash.fail((err as Error).message);
    } finally {
      setBusyId('');
    }
  };

  const role = user?.role;
  const isPatient = role === 'patient';

  const actions = (o: Order) => {
    const out: React.ReactNode[] = [];
    const busy = busyId === o._id;
    if (quick) {
      if (o.status === 'registered' && ['receptionist', 'technician', 'admin'].includes(role || '')) {
        out.push(<Button key="c" size="sm" loading={busy} onClick={(e) => act(e, o._id, () => orderService.collectSample(o._id), 'Sample marked as collected')}>Collect sample</Button>);
      }
      if (o.status === 'sample_collected' && ['technician', 'admin'].includes(role || '')) {
        out.push(<Button key="r" size="sm" loading={busy} onClick={(e) => act(e, o._id, () => orderService.receiveSample(o._id), 'Sample received, testing started')}>Receive</Button>);
      }
      if (o.status === 'approved' && ['receptionist', 'admin'].includes(role || '')) {
        out.push(<Button key="d" size="sm" variant="secondary" loading={busy} onClick={(e) => act(e, o._id, () => orderService.deliver(o._id), 'Marked as delivered')}>Delivered</Button>);
      }
    }
    if (['approved', 'delivered'].includes(o.status)) {
      out.push(
        <Button key="p" size="sm" variant="secondary" onClick={(e) => act(e, o._id, () => openBlob(() => orderService.fetchReport(o._id, false)), 'Report opened')}>
          <FileText className="h-3.5 w-3.5" /> {isPatient ? 'Report' : 'Print'}
        </Button>
      );
    }
    return out;
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder={isPatient ? 'Search by order or report number' : 'Search order, patient name, phone or sample ID'} value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" />
        </div>
        {showFilters && !statuses && (
          <select className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All statuses</option>
            {PIPELINE.map((p) => <option key={p.key} value={p.key}>{STATUS_LABEL[p.key]}</option>)}
            <option value="cancelled">Cancelled</option>
          </select>
        )}
        {showFilters && (
          <select className="input w-auto" value={pay} onChange={(e) => { setPay(e.target.value); setPage(1); }} aria-label="Filter by payment">
            <option value="">Any payment</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Part paid</option>
            <option value="paid">Paid</option>
          </select>
        )}
        <span className="num ml-auto text-xs text-muted">{total} orders</span>
      </div>

      {error && <div className="p-4"><ErrorBox message={error} retry={() => load()} /></div>}
      {loading ? (
        <div className="flex h-40 items-center justify-center"><Spinner /></div>
      ) : rows.length === 0 ? (
        <EmptyState title={emptyTitle} text={emptyText || 'Orders that match will appear here as soon as they are created.'} />
      ) : (
        <div className="overflow-x-auto">
          <table className="tbl min-w-[860px]">
            <thead>
              <tr>
                <th>Order</th>
                {!isPatient && <th>Patient</th>}
                <th>Tests</th>
                <th>Progress</th>
                <th>Payment</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o._id} className="cursor-pointer hover:bg-teal-50/50" onClick={() => router.push(`/orders/${o._id}`)}>
                  <td>
                    <Link href={`/orders/${o._id}`} onClick={(e) => e.stopPropagation()} className="num font-medium text-teal-700 hover:underline">{o.orderNo}</Link>
                    <p className="text-xs text-muted">{fmtDateTime(o.createdAt)}</p>
                    <div className="mt-1 flex gap-1">
                      {o.priority === 'urgent' && <Badge tone="amber"><Zap className="mr-0.5 h-3 w-3" />Urgent</Badge>}
                      {o.hasCritical && o.status === 'pending_approval' && <Badge tone="red">Critical</Badge>}
                      {o.collectionType === 'home' && <Badge tone="sky">Home</Badge>}
                    </div>
                  </td>
                  {!isPatient && (
                    <td>
                      <p className="font-semibold">{o.patient?.name}</p>
                      <p className="text-xs text-muted"><span className="num">{o.patient?.patientId}</span> · {o.patient?.age}y {o.patient?.gender?.[0]?.toUpperCase()}</p>
                    </td>
                  )}
                  <td className="max-w-[220px]">
                    <p className="truncate text-sm" title={o.testNames?.join(', ')}>{o.testNames?.join(', ')}</p>
                  </td>
                  <td><StatusRail status={o.status} compact /><p className="mt-1 text-xs text-muted">{STATUS_LABEL[o.status]}</p></td>
                  <td>
                    <PayBadge status={o.paymentStatus} />
                    {o.paymentStatus !== 'paid' && <p className="num mt-1 text-xs text-muted">Due {inr(o.total - o.paidAmount)}</p>}
                  </td>
                  <td>
                    <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      {actions(o)}
                      <Link href={`/orders/${o._id}`} className="btn btn-ghost btn-sm">Open</Link>
                      {role === 'admin' && <button aria-label={`Delete ${o.orderNo}`} title="Delete order" className="rounded-lg p-2 text-muted transition hover:bg-blood-50 hover:text-blood" onClick={() => setToDelete(o)}><Trash2 className="h-4 w-4" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={pages} onChange={setPage} />
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete this order?"
        loading={deleting}
        onConfirm={async () => {
          if (!toDelete) return;
          setDeleting(true);
          try {
            await orderService.remove(toDelete._id);
            flash.ok(`Order ${toDelete.orderNo} deleted`);
            setToDelete(null);
            load(true);
          } catch (e) {
            flash.fail((e as Error).message);
          } finally {
            setDeleting(false);
          }
        }}
      >
        <p>Order <span className="num font-semibold text-ink">{toDelete?.orderNo}</span> will be deleted with its results, payments and uploaded files. The patient record stays.</p>
      </ConfirmDialog>
    </div>
  );
}

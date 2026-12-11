'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Download, FileText, Paperclip, Printer, Receipt, Trash2, Upload, Zap } from 'lucide-react';
import { orderService } from '@/services/order.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { useRealtime } from '@/hooks/useRealtime';
import { openBlob } from '@/lib/files';
import { fmtDateTime, inr, STATUS_LABEL } from '@/lib/utils';
import type { Order, Payment } from '@/types';
import StatusRail from '@/components/StatusRail';
import ResultEntry from '@/components/order/ResultEntry';
import ResultsView from '@/components/order/ResultsView';
import { Badge, Button, Card, ConfirmDialog, ErrorBox, Field, Modal, PageLoader, PayBadge, StatusBadge } from '@/components/ui';

type ModalKind = null | 'cancel' | 'reject' | 'sendback' | 'pay';

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const flash = useFlash();
  const router = useRouter();
  const [delOpen, setDelOpen] = useState(false);
  const deletedByMe = useRef(false);
  const role = user!.role;
  const isStaff = role !== 'patient';
  const is = (...r: string[]) => r.includes(role);

  const [order, setOrder] = useState<Order | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [modal, setModal] = useState<ModalKind>(null);
  const [text, setText] = useState('');
  const [remarks, setRemarks] = useState('');
  const [payForm, setPayForm] = useState({ amount: '', mode: 'cash', reference: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await orderService.get(params.id);
      setOrder(res.order);
      setPayments(res.payments);
      setError('');
    } catch (e) {
      const msg = (e as Error).message;
      if (/not found/i.test(msg)) {
        if (!deletedByMe.current) flash.fail('This order was deleted');
        router.replace('/orders');
        return;
      }
      setError(msg);
    }
  }, [params.id, flash, router]);

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['order:updated', 'payment:created'], load);

  if (error && !order) return <ErrorBox message={error} retry={load} />;
  if (!order) return <PageLoader />;

  const due = order.total - order.paidAmount;
  const ready = ['approved', 'delivered'].includes(order.status);
  const closeModal = () => { setModal(null); setText(''); };

  // run an API action, show feedback, then refresh from the server
  const run = async (key: string, fn: () => Promise<unknown>, okText: string, after?: () => void) => {
    setBusy(key);
    try {
      await fn();
      flash.ok(okText);
      after?.();
      await load();
    } catch (e) {
      flash.fail((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const openReport = (download: boolean) =>
    run(download ? 'dl' : 'view', () => openBlob(() => orderService.fetchReport(order._id, download), { download, filename: `${order.reportNo || order.orderNo}.pdf` }), download ? 'Report downloaded' : 'Report opened');

  const openFile = (fileId: string) =>
    run('file' + fileId, () => openBlob(() => orderService.fetchAttachment(order._id, fileId)), 'File opened');

  return (
    <>
      <Link href={isStaff ? '/orders' : '/dashboard'} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      {/* header */}
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="num text-2xl font-semibold">{order.orderNo}</h1>
              <StatusBadge status={order.status} />
              {order.priority === 'urgent' && <Badge tone="amber"><Zap className="mr-0.5 h-3 w-3" />Urgent</Badge>}
              {order.hasCritical && order.status === 'pending_approval' && <span className="crit-pulse rounded-full bg-blood px-2.5 py-0.5 text-xs font-bold text-white">Critical value</span>}
              {order.reportNo && <Badge tone="teal">{order.reportNo}</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted">Registered {fmtDateTime(order.createdAt)} · {order.collectionType === 'home' ? 'Home collection' : 'Walk-in'}{order.referredBy ? ` · Referred by ${order.referredBy}` : ''}</p>
          </div>
          <StatusRail status={order.status} />
        </div>

        <dl className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="label">Patient</dt><dd className="font-semibold">{order.patient.name}</dd></div>
          <div><dt className="label">Patient ID</dt><dd className="num">{order.patient.patientId}</dd></div>
          <div><dt className="label">Age / Gender</dt><dd>{order.patient.age} yrs / <span className="capitalize">{order.patient.gender}</span></dd></div>
          <div><dt className="label">Mobile</dt><dd className="num">{order.patient.phone}</dd></div>
          {order.collectionAddress && <div className="sm:col-span-2 lg:col-span-4"><dt className="label">Collection address</dt><dd>{order.collectionAddress}</dd></div>}
        </dl>

        {/* action bar */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4 empty:hidden">
          {order.status === 'registered' && is('receptionist', 'technician', 'admin') && (
            <Button loading={busy === 'collect'} onClick={() => run('collect', () => orderService.collectSample(order._id), 'Sample marked as collected')}>Collect sample</Button>
          )}
          {order.status === 'sample_collected' && is('technician', 'admin') && (
            <>
              <Button loading={busy === 'receive'} onClick={() => run('receive', () => orderService.receiveSample(order._id), 'Sample received, you can enter results now')}>Receive sample and start testing</Button>
              <Button variant="secondary" onClick={() => setModal('reject')}>Reject sample</Button>
            </>
          )}
          {ready && (
            <>
              <Button loading={busy === 'view'} onClick={() => openReport(false)}><Printer className="h-4 w-4" /> View / print report</Button>
              <Button variant="secondary" loading={busy === 'dl'} onClick={() => openReport(true)}><Download className="h-4 w-4" /> Download PDF</Button>
            </>
          )}
          {order.status === 'approved' && is('receptionist', 'admin') && (
            <Button variant="secondary" loading={busy === 'deliver'} onClick={() => run('deliver', () => orderService.deliver(order._id), 'Marked as delivered')}><CheckCircle2 className="h-4 w-4" /> Mark delivered</Button>
          )}
          {is('receptionist', 'admin', 'patient') && (
            <Button variant="secondary" loading={busy === 'inv'} onClick={() => run('inv', () => openBlob(() => orderService.fetchInvoice(order._id)), 'Invoice opened')}><Receipt className="h-4 w-4" /> Invoice</Button>
          )}
          {['registered', 'sample_collected'].includes(order.status) && is('receptionist', 'admin') && (
            <Button variant="ghost" className="ml-auto text-blood" onClick={() => setModal('cancel')}>Cancel order</Button>
          )}
          {is('admin') && (
            <Button variant="ghost" className={['registered', 'sample_collected'].includes(order.status) ? 'text-blood' : 'ml-auto text-blood'} onClick={() => setDelOpen(true)}><Trash2 className="h-4 w-4" /> Delete order</Button>
          )}
        </div>
        {role === 'patient' && ready && due > 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber">A balance of {inr(due)} is pending. Please pay at the lab counter to download your report.</p>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {/* doctor panel */}
          {order.status === 'pending_approval' && is('doctor', 'admin') && (
            <Card title="Pathologist review" className={order.hasCritical ? 'border-blood' : ''}>
              {order.hasCritical && <p className="mb-3 rounded-lg bg-blood-50 p-3 text-sm font-semibold text-blood">This report has critical values. Please review before approving.</p>}
              <Field label="Remarks / interpretation (printed on the report)">
                <textarea className="input min-h-[90px]" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Example: Mild anaemia. Clinical correlation advised." />
              </Field>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button loading={busy === 'approve'} onClick={() => run('approve', () => orderService.approve(order._id, remarks), 'Report approved and signed')}><CheckCircle2 className="h-4 w-4" /> Approve and sign</Button>
                <Button variant="secondary" onClick={() => setModal('sendback')}>Send back to lab</Button>
              </div>
            </Card>
          )}

          {/* results */}
          <Card title="Test results">
            {order.status === 'processing' && is('technician', 'admin') ? (
              <ResultEntry key={order._id} order={order} onDone={(o) => { setOrder({ ...order, ...o, patient: order.patient }); load(); }} />
            ) : role === 'patient' && !ready ? (
              <p className="py-6 text-center text-sm text-muted">Your tests are in progress. Results appear here once the pathologist approves the report.</p>
            ) : ['registered', 'sample_collected', 'cancelled'].includes(order.status) || order.items.every((i) => i.results.every((r) => !r.value)) ? (
              <p className="py-6 text-center text-sm text-muted">{order.status === 'processing' ? 'Results are being entered by the lab.' : 'Results will appear here after testing starts.'}</p>
            ) : (
              <>
                <ResultsView items={order.items} />
                {order.doctorRemarks && (
                  <div className="mt-4 rounded-lg bg-teal-50 p-4 text-sm">
                    <p className="label">Pathologist remarks</p>
                    <p>{order.doctorRemarks}</p>
                    {order.approvedByName && <p className="mt-2 text-xs text-muted">Signed by {order.approvedByName}, {fmtDateTime(order.approvedAt)}</p>}
                  </div>
                )}
              </>
            )}
          </Card>

          {/* attachments */}
          {(isStaff || ready) && (
            <Card
              title="Report files"
              action={
                is('technician', 'admin') && ['processing', 'pending_approval'].includes(order.status) && (
                  <>
                    <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png" className="hidden" onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) run('upload', () => orderService.uploadFile(order._id, f), 'File uploaded');
                      e.target.value = '';
                    }} />
                    <Button size="sm" variant="secondary" loading={busy === 'upload'} onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" /> Upload PDF / image</Button>
                  </>
                )
              }
            >
              {order.attachments.length === 0 ? (
                <p className="text-sm text-muted">No file uploaded. Attach the machine printout here if the analyser gives a PDF (max 10 MB).</p>
              ) : (
                <ul className="divide-y divide-line">
                  {order.attachments.map((f) => (
                    <li key={f._id} className="flex items-center gap-3 py-2.5">
                      <Paperclip className="h-4 w-4 text-muted" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{f.originalName}</p>
                        <p className="text-xs text-muted">{(f.size / 1024).toFixed(0)} KB · {f.uploadedByName} · {fmtDateTime(f.uploadedAt)}</p>
                      </div>
                      <Button size="sm" variant="secondary" loading={busy === 'file' + f._id} onClick={() => openFile(f._id)}><FileText className="h-3.5 w-3.5" /> Open</Button>
                      {is('technician', 'admin') && ['processing', 'pending_approval'].includes(order.status) && (
                        <button aria-label="Remove file" className="rounded p-2 text-muted hover:bg-blood-50 hover:text-blood" onClick={() => run('rm', () => orderService.removeFile(order._id, f._id), 'File removed')}><Trash2 className="h-4 w-4" /></button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card title="Sample">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Sample ID</dt><dd className="num font-semibold">{order.sample.sampleId}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Type</dt><dd>{[...new Set(order.items.map((i) => i.sampleType))].join(', ')}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Status</dt><dd className="capitalize">{order.sample.status}</dd></div>
              {order.sample.collectedAt && <div className="flex justify-between"><dt className="text-muted">Collected</dt><dd className="text-right">{fmtDateTime(order.sample.collectedAt)}<br /><span className="text-xs text-muted">{order.sample.collectedByName}</span></dd></div>}
              {order.sample.receivedAt && <div className="flex justify-between"><dt className="text-muted">Received in lab</dt><dd className="text-right">{fmtDateTime(order.sample.receivedAt)}<br /><span className="text-xs text-muted">{order.sample.receivedByName}</span></dd></div>}
            </dl>
            {order.sample.status === 'rejected' && <p className="mt-3 rounded-lg bg-blood-50 p-3 text-sm text-blood">Sample rejected: {order.sample.rejectReason}. Please collect a fresh sample.</p>}
          </Card>

          <Card title="Billing" action={<PayBadge status={order.paymentStatus} />}>
            <ul className="space-y-1.5 text-sm">
              {order.items.map((i) => <li key={i._id} className="flex justify-between gap-3"><span className="truncate">{i.name}</span><span className="num">{inr(i.price)}</span></li>)}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="num">{inr(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd className="num">- {inr(order.discount)}</dd></div>}
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="num">{inr(order.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Paid</dt><dd className="num text-leaf">{inr(order.paidAmount)}</dd></div>
              {due > 0 && <div className="flex justify-between font-semibold text-blood"><dt>Balance due</dt><dd className="num">{inr(due)}</dd></div>}
            </dl>
            {payments.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-muted">
                {payments.map((p) => <li key={p._id} className="flex justify-between"><span><span className="num">{p.receiptNo}</span> · {p.mode.toUpperCase()}</span><span className="num">{inr(p.amount)}</span></li>)}
              </ul>
            )}
            {due > 0 && order.status !== 'cancelled' && is('receptionist', 'admin') && (
              <Button className="mt-4 w-full" onClick={() => { setPayForm({ amount: String(due), mode: 'cash', reference: '' }); setModal('pay'); }}>Receive payment</Button>
            )}
          </Card>

          <Card title="Timeline">
            <ol className="relative space-y-4 border-l-2 border-line pl-5">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white ${i === 0 ? 'bg-teal' : 'bg-slate-300'}`} />
                  <p className="text-sm font-semibold">{STATUS_LABEL[h.status as keyof typeof STATUS_LABEL] || h.status}</p>
                  {h.note && <p className="text-xs text-muted">{h.note}</p>}
                  <p className="text-xs text-muted">{h.byName} · {fmtDateTime(h.at)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={delOpen}
        onClose={() => setDelOpen(false)}
        title="Delete this order permanently?"
        loading={busy === 'del'}
        onConfirm={async () => {
          setBusy('del');
          deletedByMe.current = true;
          try {
            await orderService.remove(order._id);
            flash.ok('Order deleted');
            router.replace('/orders');
          } catch (e) {
            deletedByMe.current = false;
            flash.fail((e as Error).message);
            setBusy('');
          }
        }}
      >
        <p>Order <span className="num font-semibold text-ink">{order.orderNo}</span> will be deleted with its results, payments, uploaded files and notifications. The patient record stays. This cannot be undone.</p>
      </ConfirmDialog>

      {/* reason modals */}
      <Modal open={modal === 'cancel' || modal === 'reject' || modal === 'sendback'} onClose={closeModal} title={modal === 'reject' ? 'Reject this sample' : modal === 'sendback' ? 'Send back to the lab' : 'Cancel this order'}>
        <Field label={modal === 'sendback' ? 'What should the technician recheck?' : modal === 'reject' ? 'Reason (for example: hemolysed, insufficient quantity)' : 'Reason (optional)'}>
          <textarea className="input min-h-[80px]" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal}>Close</Button>
          <Button
            variant={modal === 'sendback' ? 'primary' : 'danger'}
            loading={!!busy}
            disabled={modal !== 'cancel' && !text.trim()}
            onClick={() =>
              run(
                'reason',
                () => (modal === 'reject' ? orderService.rejectSample(order._id, text) : modal === 'sendback' ? orderService.sendBack(order._id, text) : orderService.cancel(order._id, text)),
                modal === 'reject' ? 'Sample rejected, receptionist notified' : modal === 'sendback' ? 'Sent back to the lab' : 'Order cancelled',
                closeModal
              )
            }
          >
            {modal === 'reject' ? 'Reject sample' : modal === 'sendback' ? 'Send back' : 'Cancel order'}
          </Button>
        </div>
      </Modal>

      <Modal open={modal === 'pay'} onClose={closeModal} title="Receive payment">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Amount (balance ${inr(due)})`}><input className="input num" inputMode="decimal" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></Field>
          <Field label="Mode">
            <select className="input" value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })}>
              <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option>
            </select>
          </Field>
          <Field label="Reference / UTR (optional)" className="sm:col-span-2"><input className="input" value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal}>Close</Button>
          <Button loading={busy === 'pay'} onClick={() => run('pay', () => orderService.addPayment(order._id, { amount: Number(payForm.amount), mode: payForm.mode, reference: payForm.reference }), 'Payment recorded', closeModal)}>Save payment</Button>
        </div>
      </Modal>
    </>
  );
}

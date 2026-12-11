'use client';

import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { CalendarClock, Home, MapPin, Trash2 } from 'lucide-react';
import { appointmentService } from '@/services/appointment.service';
import { testService } from '@/services/test.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { useRealtime } from '@/hooks/useRealtime';
import { fmtDate } from '@/lib/utils';
import type { Appointment, TestDef } from '@/types';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorBox, Field, PageHeader, PageLoader } from '@/components/ui';

const SLOTS = ['07:00 - 09:00 AM', '09:00 - 11:00 AM', '11:00 AM - 01:00 PM', '04:00 - 06:00 PM'];
const TONE = { requested: 'amber', confirmed: 'sky', completed: 'green', cancelled: 'red' } as const;
const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);

export default function AppointmentsPage() {
  const { user } = useAuth();
  const flash = useFlash();
  const isPatient = user?.role === 'patient';
  const [list, setList] = useState<Appointment[] | null>(null);
  const [tests, setTests] = useState<TestDef[]>([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('requested,confirmed');
  const [busy, setBusy] = useState('');
  const [toDelete, setToDelete] = useState<Appointment | null>(null);
  const [f, setF] = useState({ date: tomorrow(), slot: SLOTS[1], type: 'walk-in' as 'walk-in' | 'home', address: '', tests: [] as string[], notes: '' });

  const load = useCallback(async () => {
    try { setList(await appointmentService.list(isPatient ? undefined : tab)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [isPatient, tab]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (isPatient) testService.list({ active: true }).then(setTests).catch(() => {}); }, [isPatient]);
  useRealtime(['appointment:updated'], load);

  const book = async () => {
    setBusy('book');
    try {
      await appointmentService.create({ ...f, address: f.type === 'home' ? f.address : undefined });
      flash.ok('Request sent. The lab will confirm your visit.');
      setF({ ...f, notes: '', tests: [] });
      load();
    } catch (e) { flash.fail((e as Error).message); } finally { setBusy(''); }
  };

  const setStatus = async (id: string, status: Appointment['status']) => {
    setBusy(id + status);
    try { await appointmentService.setStatus(id, status); flash.ok(`Marked as ${status}`); load(); } catch (e) { flash.fail((e as Error).message); } finally { setBusy(''); }
  };

  return (
    <>
      <PageHeader title="Appointments" subtitle={isPatient ? 'Book a lab visit or a home sample collection.' : 'Visit and home collection requests from patients.'} />
      <div className={clsx('grid gap-4', isPatient && 'lg:grid-cols-[380px_1fr]')}>
        {isPatient && (
          <Card title="Book a visit" className="self-start">
            <div className="space-y-4">
              <Field label="Date"><input className="input" type="date" min={tomorrow().slice(0, 8) + '01'} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
              <Field label="Time slot"><select className="input" value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value })}>{SLOTS.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Where"><select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as 'walk-in' | 'home' })}><option value="walk-in">Visit the lab</option><option value="home">Home sample collection</option></select></Field>
              {f.type === 'home' && <Field label="Home address"><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>}
              <Field label="Tests you want (optional)">
                <select multiple className="input h-32" value={f.tests} onChange={(e) => setF({ ...f, tests: Array.from(e.target.selectedOptions).map((o) => o.value) })}>
                  {tests.map((t) => <option key={t._id} value={t.name}>{t.name}</option>)}
                </select>
              </Field>
              <Field label="Notes (optional)"><input className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Doctor advice, fasting, etc." /></Field>
              <Button className="w-full" loading={busy === 'book'} onClick={book}><CalendarClock className="h-4 w-4" /> Request appointment</Button>
            </div>
          </Card>
        )}

        <div>
          {!isPatient && (
            <div className="mb-3 flex flex-wrap gap-2">
              {[['requested,confirmed', 'Upcoming'], ['requested', 'New requests'], ['completed', 'Completed'], ['cancelled', 'Cancelled']].map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)} className={clsx('rounded-full px-3.5 py-1.5 text-sm font-semibold', tab === k ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line')}>{l}</button>
              ))}
            </div>
          )}
          {error && <ErrorBox message={error} retry={load} />}
          {!list && !error && <PageLoader />}
          {list && list.length === 0 && <div className="card"><EmptyState title="No appointments" text={isPatient ? 'Your requested visits will be listed here.' : 'New requests show up here the moment a patient books.'} /></div>}
          <ul className="space-y-3">
            {list?.map((a) => (
              <li key={a._id} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <span className="num text-lg font-semibold leading-none">{new Date(a.date).getDate()}</span>
                  <span className="text-xs">{new Date(a.date).toLocaleDateString('en-IN', { month: 'short' })}</span>
                </div>
                <div className="min-w-[200px] flex-1">
                  <p className="font-semibold">{!isPatient && `${a.patient?.name} · `}{fmtDate(a.date)} {a.slot && <span className="font-normal text-muted">· {a.slot}</span>}</p>
                  <p className="flex items-center gap-1 text-sm text-muted">{a.type === 'home' ? <><Home className="h-3.5 w-3.5" /> Home collection{a.address && <><MapPin className="ml-1 h-3.5 w-3.5" />{a.address}</>}</> : 'Visit the lab'}</p>
                  {a.tests.length > 0 && <p className="text-sm">{a.tests.join(', ')}</p>}
                  {a.notes && <p className="text-xs text-muted">{a.notes}</p>}
                  {!isPatient && <p className="num text-xs text-muted">{a.patient?.phone}</p>}
                </div>
                <Badge tone={TONE[a.status]}>{a.status[0].toUpperCase() + a.status.slice(1)}</Badge>
                {user?.role === 'admin' && <button aria-label="Delete appointment" title="Delete appointment" className="rounded-lg p-2 text-muted transition hover:bg-blood-50 hover:text-blood" onClick={() => setToDelete(a)}><Trash2 className="h-4 w-4" /></button>}
                {!isPatient && ['requested', 'confirmed'].includes(a.status) && (
                  <div className="flex gap-2">
                    {a.status === 'requested' && <Button size="sm" loading={busy === a._id + 'confirmed'} onClick={() => setStatus(a._id, 'confirmed')}>Confirm</Button>}
                    {a.status === 'confirmed' && <Button size="sm" loading={busy === a._id + 'completed'} onClick={() => setStatus(a._id, 'completed')}>Completed</Button>}
                    <Button size="sm" variant="secondary" loading={busy === a._id + 'cancelled'} onClick={() => setStatus(a._id, 'cancelled')}>Cancel</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete this appointment?"
        loading={busy === 'del'}
        onConfirm={async () => {
          if (!toDelete) return;
          setBusy('del');
          try { await appointmentService.remove(toDelete._id); flash.ok('Appointment deleted'); setToDelete(null); load(); } catch (e) { flash.fail((e as Error).message); } finally { setBusy(''); }
        }}
      >
        <p>The appointment request of <span className="font-semibold text-ink">{toDelete?.patient?.name}</span> on {toDelete && fmtDate(toDelete.date)} will be removed.</p>
      </ConfirmDialog>
    </>
  );
}

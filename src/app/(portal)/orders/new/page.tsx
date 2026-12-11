'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import { Check, Search, UserPlus, X, Zap } from 'lucide-react';
import { orderService } from '@/services/order.service';
import { patientService, NewPatient } from '@/services/patient.service';
import { testService } from '@/services/test.service';
import { useFlash } from '@/context/FlashContext';
import { inr } from '@/lib/utils';
import type { Patient, TestDef } from '@/types';
import { Button, Card, ErrorBox, Field, PageHeader, PageLoader } from '@/components/ui';

const emptyPatient = { name: '', age: '', gender: 'male', phone: '', email: '', address: '' };

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const flash = useFlash();

  const [tests, setTests] = useState<TestDef[] | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [selected, setSelected] = useState<Patient | null>(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Patient[]>([]);
  const [np, setNp] = useState(emptyPatient);
  const [picked, setPicked] = useState<string[]>([]);
  const [tq, setTq] = useState('');
  const [cat, setCat] = useState('All');
  const [collectionType, setCollectionType] = useState<'walk-in' | 'home'>('walk-in');
  const [address, setAddress] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [priority, setPriority] = useState<'routine' | 'urgent'>('routine');
  const [discount, setDiscount] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('cash');
  const [payRef, setPayRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    testService.list({ active: true }).then(setTests).catch((e) => setLoadErr(e.message));
    const pre = params.get('patient');
    if (pre) patientService.get(pre).then((r) => setSelected(r.patient)).catch(() => {});
  }, [params]);

  useEffect(() => {
    if (!q.trim()) { setFound([]); return; }
    const t = setTimeout(() => patientService.list({ search: q, limit: 6 }).then((r) => setFound(r.data)).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q]);

  const categories = useMemo(() => ['All', ...Array.from(new Set((tests || []).map((t) => t.category)))], [tests]);
  const visible = (tests || []).filter((t) => (cat === 'All' || t.category === cat) && `${t.name} ${t.code}`.toLowerCase().includes(tq.toLowerCase()));
  const chosen = (tests || []).filter((t) => picked.includes(t._id));
  const subtotal = chosen.reduce((s, t) => s + t.price, 0);
  const disc = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const total = subtotal - disc;
  const pay = Math.min(Math.max(Number(payAmount) || 0, 0), total);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = async () => {
    setError('');
    if (mode === 'existing' && !selected) return setError('Choose a patient, or switch to "New patient".');
    if (!chosen.length) return setError('Select at least one test.');
    setBusy(true);
    try {
      const patientBody: NewPatient | undefined = mode === 'new'
        ? { name: np.name, age: Number(np.age), gender: np.gender as Patient['gender'], phone: np.phone, email: np.email || undefined, address: np.address || undefined }
        : undefined;
      const order = await orderService.create({
        patientId: mode === 'existing' ? selected!._id : undefined,
        patient: patientBody,
        testIds: picked,
        discount: disc,
        payment: pay > 0 ? { amount: pay, mode: payMode, reference: payRef || undefined } : undefined,
        referredBy: referredBy || undefined,
        collectionType,
        collectionAddress: collectionType === 'home' ? address : undefined,
        priority,
      });
      flash.ok(`Order ${order.orderNo} created`);
      router.push(`/orders/${order._id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  if (loadErr) return <ErrorBox message={loadErr} />;
  if (!tests) return <PageLoader />;

  return (
    <>
      <PageHeader title="New registration" subtitle="Add the patient, pick tests, take payment. A sample ID is generated automatically." />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card title="1. Patient">
            <div className="mb-4 inline-flex rounded-lg border border-line p-0.5 text-sm">
              {(['existing', 'new'] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} className={clsx('rounded-md px-3 py-1.5 font-semibold', mode === m ? 'bg-ink text-white' : 'text-muted')}>
                  {m === 'existing' ? 'Existing patient' : 'New patient'}
                </button>
              ))}
            </div>

            {mode === 'existing' ? (
              selected ? (
                <div className="flex items-center justify-between rounded-lg bg-teal-50 p-3">
                  <div>
                    <p className="font-semibold">{selected.name}</p>
                    <p className="text-xs text-muted"><span className="num">{selected.patientId}</span> · {selected.age}y {selected.gender} · <span className="num">{selected.phone}</span></p>
                  </div>
                  <button className="rounded p-1.5 text-muted hover:bg-white" aria-label="Change patient" onClick={() => setSelected(null)}><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input className="input pl-9" placeholder="Search by name, mobile or patient ID" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
                  </div>
                  {found.length > 0 && (
                    <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
                      {found.map((p) => (
                        <li key={p._id}>
                          <button className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-teal-50" onClick={() => { setSelected(p); setQ(''); }}>
                            <span><span className="font-semibold">{p.name}</span> <span className="text-xs text-muted">{p.age}y {p.gender}</span></span>
                            <span className="num text-xs text-muted">{p.phone} · {p.patientId}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {q.trim() && found.length === 0 && (
                    <p className="mt-2 text-sm text-muted">No patient found. <button className="font-semibold text-teal underline" onClick={() => { setMode('new'); setNp({ ...emptyPatient, phone: /^\d+$/.test(q) ? q : '', name: /^\d+$/.test(q) ? '' : q }); }}>Add as a new patient</button></p>
                  )}
                </div>
              )
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" className="sm:col-span-2"><input className="input" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} /></Field>
                <Field label="Age (years)"><input className="input num" inputMode="numeric" value={np.age} onChange={(e) => setNp({ ...np, age: e.target.value })} /></Field>
                <Field label="Gender">
                  <select className="input" value={np.gender} onChange={(e) => setNp({ ...np, gender: e.target.value })}>
                    <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Mobile number" hint="Patient logs in with this number. First password is the same number."><input className="input num" inputMode="tel" value={np.phone} onChange={(e) => setNp({ ...np, phone: e.target.value })} /></Field>
                <Field label="Email (optional)"><input className="input" type="email" value={np.email} onChange={(e) => setNp({ ...np, email: e.target.value })} /></Field>
                <Field label="Address (optional)" className="sm:col-span-2"><input className="input" value={np.address} onChange={(e) => setNp({ ...np, address: e.target.value })} /></Field>
              </div>
            )}
          </Card>

          <Card title="2. Tests">
            <div className="mb-3 flex flex-wrap gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input className="input pl-9" placeholder="Search tests" value={tq} onChange={(e) => setTq(e.target.value)} />
              </div>
              <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <ul className="grid max-h-[340px] gap-2 overflow-y-auto sm:grid-cols-2">
              {visible.map((t) => {
                const on = picked.includes(t._id);
                return (
                  <li key={t._id}>
                    <button onClick={() => toggle(t._id)} aria-pressed={on} className={clsx('flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors', on ? 'border-teal bg-teal-50' : 'border-line hover:bg-slate-50')}>
                      <span className={clsx('flex h-5 w-5 shrink-0 items-center justify-center rounded border', on ? 'border-teal bg-teal text-white' : 'border-slate-300')}>{on && <Check className="h-3.5 w-3.5" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{t.name}</span>
                        <span className="text-xs text-muted">{t.category} · {t.sampleType}</span>
                      </span>
                      <span className="num text-sm font-semibold">{inr(t.price)}</span>
                    </button>
                  </li>
                );
              })}
              {visible.length === 0 && <li className="col-span-full py-6 text-center text-sm text-muted">No test matches your search.</li>}
            </ul>
          </Card>

          <Card title="3. Collection">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sample collection">
                <select className="input" value={collectionType} onChange={(e) => setCollectionType(e.target.value as 'walk-in' | 'home')}>
                  <option value="walk-in">At the lab (walk-in)</option><option value="home">Home collection</option>
                </select>
              </Field>
              <Field label="Referred by (doctor)"><input className="input" value={referredBy} onChange={(e) => setReferredBy(e.target.value)} placeholder="Self" /></Field>
              {collectionType === 'home' && <Field label="Home address" className="sm:col-span-2"><input className="input" value={address} onChange={(e) => setAddress(e.target.value)} /></Field>}
              <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
                <input type="checkbox" checked={priority === 'urgent'} onChange={(e) => setPriority(e.target.checked ? 'urgent' : 'routine')} />
                <Zap className="h-4 w-4 text-amber" /> Mark as urgent (shown first to the lab)
              </label>
            </div>
          </Card>
        </div>

        <aside className="xl:sticky xl:top-20 xl:self-start">
          <Card title="Bill">
            {chosen.length === 0 ? (
              <p className="text-sm text-muted">Selected tests will be listed here.</p>
            ) : (
              <ul className="mb-3 space-y-1.5 text-sm">
                {chosen.map((t) => <li key={t._id} className="flex justify-between gap-2"><span className="truncate">{t.name}</span><span className="num">{inr(t.price)}</span></li>)}
              </ul>
            )}
            <div className="space-y-2 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="num">{inr(subtotal)}</span></div>
              <div className="flex items-center justify-between gap-3"><label htmlFor="disc" className="text-muted">Discount (₹)</label><input id="disc" className="input num w-28 py-1 text-right" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
              <div className="flex justify-between text-base font-bold"><span>Total</span><span className="num">{inr(total)}</span></div>
            </div>
            <div className="mt-4 space-y-3 border-t border-line pt-3">
              <Field label="Payment received now (₹)"><input className="input num" inputMode="decimal" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="0" /></Field>
              <button className="text-xs font-semibold text-teal hover:underline" onClick={() => setPayAmount(String(total))}>Full amount {inr(total)}</button>
              {pay > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  <select className="input" value={payMode} onChange={(e) => setPayMode(e.target.value)} aria-label="Payment mode"><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option></select>
                  <input className="input" placeholder="UTR / ref" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
                </div>
              )}
              <p className="text-xs text-muted">Balance due: <span className="num font-semibold text-ink">{inr(total - pay)}</span></p>
            </div>
            {error && <p role="alert" className="mt-3 rounded-lg bg-blood-50 p-3 text-sm text-blood">{error}</p>}
            <Button className="mt-4 w-full py-2.5" loading={busy} onClick={submit}><UserPlus className="h-4 w-4" /> Register and create order</Button>
          </Card>
        </aside>
      </div>
    </>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Inner />
    </Suspense>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Trash2 } from 'lucide-react';
import { patientService } from '@/services/patient.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { useRealtime } from '@/hooks/useRealtime';
import { fmtDate } from '@/lib/utils';
import type { Patient } from '@/types';
import { Button, EmptyState, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner } from '@/components/ui';
import DeletePatientDialog from '@/components/DeletePatientDialog';

const blank = { name: '', age: '', gender: 'male', phone: '', email: '', address: '' };

export default function PatientsPage() {
  const { user } = useAuth();
  const flash = useFlash();
  const canAdd = user?.role === 'receptionist' || user?.role === 'admin';
  const [rows, setRows] = useState<Patient[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<Patient | null>(null);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const r = await patientService.list({ search: debounced || undefined, page, limit: 15 });
      setRows(r.data); setPages(r.pages); setError('');
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, [debounced, page]);

  useEffect(() => { load(); }, [load]);
  useRealtime(['patient:created', 'patient:deleted'], () => load(true));

  const save = async () => {
    setBusy(true);
    try {
      await patientService.create({ name: form.name, age: Number(form.age), gender: form.gender as Patient['gender'], phone: form.phone, email: form.email || undefined, address: form.address || undefined });
      flash.ok('Patient added');
      setOpen(false); setForm(blank); load(true);
    } catch (e) { flash.fail((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Patients" subtitle="Every registered patient and their order history." actions={canAdd && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add patient</Button>} />
      <div className="card overflow-hidden">
        <div className="border-b border-line p-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search by name, mobile or patient ID" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search patients" />
          </div>
        </div>
        {error && <div className="p-4"><ErrorBox message={error} retry={() => load()} /></div>}
        {loading ? <div className="flex h-40 items-center justify-center"><Spinner /></div> : rows.length === 0 ? (
          <EmptyState title="No patients found" text="Add a patient here or while creating a new registration." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[640px]">
              <thead><tr><th>Patient</th><th>ID</th><th>Age / Gender</th><th>Mobile</th><th>Registered</th><th /></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p._id} className="hover:bg-teal-50/50">
                    <td className="font-semibold">{p.name}</td>
                    <td className="num text-muted">{p.patientId}</td>
                    <td className="capitalize">{p.age} / {p.gender}</td>
                    <td className="num">{p.phone}</td>
                    <td className="text-muted">{fmtDate(p.createdAt)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Link href={`/patients/${p._id}`} className="btn btn-ghost btn-sm">Open</Link>
                        {isAdmin && <button aria-label={`Delete ${p.name}`} title="Delete patient" className="rounded-lg p-2 text-muted transition hover:bg-blood-50 hover:text-blood" onClick={() => setToDelete(p)}><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onChange={setPage} />
      </div>

      <DeletePatientDialog patient={toDelete} onClose={() => setToDelete(null)} onDeleted={() => load(true)} />
      <Modal open={open} onClose={() => setOpen(false)} title="Add patient">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" className="sm:col-span-2"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></Field>
          <Field label="Age"><input className="input num" inputMode="numeric" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></Field>
          <Field label="Gender"><select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></Field>
          <Field label="Mobile number" hint="Also the patient's login. First password is the same number."><input className="input num" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email (optional)"><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Address (optional)" className="sm:col-span-2"><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Close</Button><Button loading={busy} onClick={save}>Save patient</Button></div>
      </Modal>
    </>
  );
}

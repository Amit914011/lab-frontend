'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { testService } from '@/services/test.service';
import { useFlash } from '@/context/FlashContext';
import { inr } from '@/lib/utils';
import type { Param, TestDef } from '@/types';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorBox, Field, Modal, PageHeader, PageLoader } from '@/components/ui';

interface PRow { name: string; unit: string; resultType: 'number' | 'text'; refMin: string; refMax: string; refText: string; criticalLow: string; criticalHigh: string }
const blankRow = (): PRow => ({ name: '', unit: '', resultType: 'number', refMin: '', refMax: '', refText: '', criticalLow: '', criticalHigh: '' });
const s = (n?: number) => (n === undefined || n === null ? '' : String(n));
const n = (v: string) => (v.trim() === '' ? undefined : Number(v));

export default function TestsPage() {
  const flash = useFlash();
  const [tests, setTests] = useState<TestDef[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TestDef | null>(null);
  const [f, setF] = useState({ code: '', name: '', category: 'Biochemistry', sampleType: 'Serum', price: '', turnaroundHours: '24', instructions: '', isActive: true });
  const [rows, setRows] = useState<PRow[]>([blankRow()]);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<TestDef | null>(null);

  const load = useCallback(async () => {
    try { setTests(await testService.list()); setError(''); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openEditor = (t: TestDef | null) => {
    setEditing(t);
    setF(t ? { code: t.code, name: t.name, category: t.category, sampleType: t.sampleType, price: String(t.price), turnaroundHours: String(t.turnaroundHours), instructions: t.instructions || '', isActive: t.isActive } : { code: '', name: '', category: 'Biochemistry', sampleType: 'Serum', price: '', turnaroundHours: '24', instructions: '', isActive: true });
    setRows(t ? t.parameters.map((p) => ({ name: p.name, unit: p.unit || '', resultType: p.resultType, refMin: s(p.refMin), refMax: s(p.refMax), refText: p.refText || '', criticalLow: s(p.criticalLow), criticalHigh: s(p.criticalHigh) })) : [blankRow()]);
    setOpen(true);
  };

  const setRow = (i: number, patch: Partial<PRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const save = async () => {
    setBusy(true);
    try {
      const parameters: Param[] = rows.filter((r) => r.name.trim()).map((r) => ({ name: r.name, unit: r.unit, resultType: r.resultType, refMin: n(r.refMin), refMax: n(r.refMax), refText: r.refText || undefined, criticalLow: n(r.criticalLow), criticalHigh: n(r.criticalHigh) }));
      const body = { code: f.code, name: f.name, category: f.category, sampleType: f.sampleType, price: Number(f.price), turnaroundHours: Number(f.turnaroundHours), instructions: f.instructions, isActive: f.isActive, parameters };
      if (editing) await testService.update(editing._id, body); else await testService.create(body);
      flash.ok(editing ? 'Test updated' : 'Test added');
      setOpen(false); load();
    } catch (e) { flash.fail((e as Error).message); } finally { setBusy(false); }
  };

  if (error) return <ErrorBox message={error} retry={load} />;
  if (!tests) return <PageLoader />;
  const shown = tests.filter((t) => `${t.name} ${t.code} ${t.category}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <PageHeader title="Test catalog" subtitle="Tests, prices and normal ranges. Changing a test affects new orders only, old reports stay as they were." actions={<Button onClick={() => openEditor(null)}><Plus className="h-4 w-4" /> Add test</Button>} />
      <div className="card overflow-hidden">
        <div className="border-b border-line p-3"><input className="input max-w-md" placeholder="Search tests" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Search tests" /></div>
        {shown.length === 0 ? <EmptyState title="No tests found" /> : (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[720px]">
              <thead><tr><th>Code</th><th>Test</th><th>Category</th><th>Sample</th><th>Parameters</th><th className="text-right">Price</th><th /></tr></thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t._id}>
                    <td className="num text-muted">{t.code}</td>
                    <td className="font-semibold">{t.name} {!t.isActive && <Badge tone="slate">Inactive</Badge>}</td>
                    <td>{t.category}</td><td>{t.sampleType}</td>
                    <td className="num">{t.parameters.length}</td>
                    <td className="num text-right">{inr(t.price)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEditor(t)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                        <button aria-label={`Delete ${t.name}`} title="Delete test" className="rounded-lg p-2 text-muted transition hover:bg-blood-50 hover:text-blood" onClick={() => setToDelete(t)}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete this test?"
        loading={busy}
        onConfirm={async () => {
          if (!toDelete) return;
          setBusy(true);
          try { await testService.remove(toDelete._id); flash.ok('Test deleted'); setToDelete(null); load(); } catch (e) { flash.fail((e as Error).message); } finally { setBusy(false); }
        }}
      >
        <p><span className="font-semibold text-ink">{toDelete?.name}</span> will be removed from the catalog. Old orders and reports keep their own copy, so nothing already issued changes. To only stop new orders, untick "Available for new orders" instead.</p>
      </ConfirmDialog>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit test' : 'Add test'} wide>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Code"><input className="input num uppercase" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} disabled={!!editing} /></Field>
          <Field label="Test name" className="sm:col-span-2"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Category"><input className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></Field>
          <Field label="Sample type"><input className="input" value={f.sampleType} onChange={(e) => setF({ ...f, sampleType: e.target.value })} /></Field>
          <Field label="Price (₹)"><input className="input num" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
          <Field label="Report time (hours)"><input className="input num" inputMode="numeric" value={f.turnaroundHours} onChange={(e) => setF({ ...f, turnaroundHours: e.target.value })} /></Field>
          <Field label="Patient instructions" className="sm:col-span-2"><input className="input" value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} placeholder="Example: 10-12 hours fasting" /></Field>
          <label className="flex items-center gap-2 text-sm font-medium sm:col-span-3"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Available for new orders</label>
        </div>

        <h3 className="mb-2 mt-6 text-sm font-bold">Parameters and normal ranges</h3>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-line p-3 md:grid-cols-[1.4fr_.7fr_.8fr_.7fr_.7fr_.9fr_auto]">
              <input className="input col-span-2 md:col-span-1" placeholder="Parameter name" value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} aria-label="Parameter name" />
              <input className="input" placeholder="Unit" value={r.unit} onChange={(e) => setRow(i, { unit: e.target.value })} aria-label="Unit" />
              <select className="input" value={r.resultType} onChange={(e) => setRow(i, { resultType: e.target.value as 'number' | 'text' })} aria-label="Result type"><option value="number">Number</option><option value="text">Text</option></select>
              {r.resultType === 'number' ? (
                <>
                  <input className="input num" placeholder="Min" inputMode="decimal" value={r.refMin} onChange={(e) => setRow(i, { refMin: e.target.value })} aria-label="Normal minimum" />
                  <input className="input num" placeholder="Max" inputMode="decimal" value={r.refMax} onChange={(e) => setRow(i, { refMax: e.target.value })} aria-label="Normal maximum" />
                  <div className="flex gap-1">
                    <input className="input num" placeholder="Crit <" inputMode="decimal" value={r.criticalLow} onChange={(e) => setRow(i, { criticalLow: e.target.value })} aria-label="Critical below" />
                    <input className="input num" placeholder="Crit >" inputMode="decimal" value={r.criticalHigh} onChange={(e) => setRow(i, { criticalHigh: e.target.value })} aria-label="Critical above" />
                  </div>
                </>
              ) : (
                <input className="input col-span-2 md:col-span-3" placeholder="Normal text, e.g. Negative" value={r.refText} onChange={(e) => setRow(i, { refText: e.target.value })} aria-label="Normal text" />
              )}
              <button className="rounded p-2 text-muted hover:bg-blood-50 hover:text-blood" aria-label="Remove parameter" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => setRows((r) => [...r, blankRow()])}><Plus className="h-3.5 w-3.5" /> Add parameter</Button>
        <p className="mt-2 text-xs text-muted">Critical limits are optional. A value outside them is flagged critical and the pathologist is alerted at once.</p>

        <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Close</Button><Button loading={busy} onClick={save}>Save test</Button></div>
      </Modal>
    </>
  );
}

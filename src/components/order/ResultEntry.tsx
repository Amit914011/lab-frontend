'use client';

import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { orderService, ResultInput } from '@/services/order.service';
import { useFlash } from '@/context/FlashContext';
import { isCritical, previewFlag, rangeText } from '@/lib/utils';
import type { Flag, Order } from '@/types';
import { Button, Modal } from '../ui';
import { FlagBadge } from './ResultsView';

interface Props {
  order: Order;
  onDone: (o: Order) => void;
}

export default function ResultEntry({ order, onDone }: Props) {
  const flash = useFlash();
  const [values, setValues] = useState<Record<string, { value: string; flag?: Flag }>>(() => {
    const init: Record<string, { value: string; flag?: Flag }> = {};
    order.items.forEach((it) => it.results.forEach((r) => (init[r._id] = { value: r.value || '', flag: r.flag })));
    return init;
  });
  const [busy, setBusy] = useState<'save' | 'submit' | ''>('');
  const [confirm, setConfirm] = useState(false);

  const payload = (): ResultInput[] =>
    order.items.map((it) => ({
      itemId: it._id,
      results: it.results.map((r) => ({ resultId: r._id, value: values[r._id]?.value ?? '', flag: values[r._id]?.flag })),
    }));

  const stats = useMemo(() => {
    let filled = 0, total = 0, critical = 0;
    order.items.forEach((it) => it.results.forEach((r) => {
      total += 1;
      const v = values[r._id];
      if (v?.value.trim()) filled += 1;
      if (isCritical(previewFlag(r, v?.value || '', v?.flag))) critical += 1;
    }));
    return { filled, total, critical };
  }, [values, order.items]);

  const run = async (submit: boolean) => {
    setBusy(submit ? 'submit' : 'save');
    try {
      const updated = await orderService.saveResults(order._id, payload(), submit);
      flash.ok(submit ? 'Results submitted to the pathologist' : 'Draft saved');
      setConfirm(false);
      onDone(updated);
    } catch (e) {
      setConfirm(false);
      flash.fail((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted"><span className="num font-semibold text-ink">{stats.filled}/{stats.total}</span> values entered. Flags update as you type.</p>
        {stats.critical > 0 && <span className="crit-pulse rounded-full bg-blood px-3 py-1 text-xs font-bold text-white">{stats.critical} critical value{stats.critical > 1 ? 's' : ''}</span>}
      </div>

      <div className="space-y-5">
        {order.items.map((it) => (
          <div key={it._id}>
            <h3 className="mb-2 text-sm font-bold text-teal-700">{it.name}</h3>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="tbl min-w-[600px]">
                <thead><tr><th>Parameter</th><th className="w-44">Result</th><th>Unit</th><th>Reference</th><th className="w-32">Flag</th></tr></thead>
                <tbody>
                  {it.results.map((r) => {
                    const v = values[r._id] || { value: '' };
                    const flag = previewFlag(r, v.value, v.flag);
                    return (
                      <tr key={r._id} className={clsx(isCritical(flag) && 'bg-blood-50')}>
                        <td className="font-medium">{r.name}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <input
                              className={clsx('input num py-1.5', isCritical(flag) && 'border-blood focus:border-blood focus:ring-blood/20')}
                              inputMode={r.resultType === 'number' ? 'decimal' : 'text'}
                              value={v.value}
                              onChange={(e) => setValues((s) => ({ ...s, [r._id]: { ...s[r._id], value: e.target.value } }))}
                              aria-label={`${it.name} ${r.name}`}
                            />
                          </div>
                        </td>
                        <td className="text-muted">{r.unit}</td>
                        <td className="num text-muted">{rangeText(r)}</td>
                        <td>
                          {r.resultType === 'text' && v.value.trim() ? (
                            <label className="flex items-center gap-1.5 text-xs">
                              <input type="checkbox" checked={v.flag === 'abnormal'} onChange={(e) => setValues((s) => ({ ...s, [r._id]: { ...s[r._id], flag: e.target.checked ? 'abnormal' : 'normal' } }))} />
                              Abnormal
                            </label>
                          ) : (
                            <FlagBadge flag={flag} />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" loading={busy === 'save'} onClick={() => run(false)}>Save draft</Button>
        <Button loading={busy === 'submit'} onClick={() => setConfirm(true)}>Submit for approval</Button>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit results for approval?">
        <p className="text-sm text-muted">After you submit, the pathologist will verify the report. You can edit again only if they send it back.</p>
        {stats.critical > 0 && <p className="mt-3 rounded-lg bg-blood-50 p-3 text-sm font-semibold text-blood">This report has {stats.critical} critical value{stats.critical > 1 ? 's' : ''}. The pathologist will be alerted immediately.</p>}
        {stats.filled < stats.total && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber">{stats.total - stats.filled} values are empty. This works only if you have uploaded the machine report.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Keep editing</Button>
          <Button loading={busy === 'submit'} onClick={() => run(true)}>Yes, submit</Button>
        </div>
      </Modal>
    </div>
  );
}

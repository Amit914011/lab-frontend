import clsx from 'clsx';
import type { Flag, OrderItem } from '@/types';
import { isCritical, rangeText } from '@/lib/utils';

const LABEL: Record<Flag, string> = { normal: '', low: 'Low', high: 'High', 'critical-low': 'Critical low', 'critical-high': 'Critical high', abnormal: 'Abnormal' };

export function FlagBadge({ flag }: { flag?: Flag }) {
  if (!flag || flag === 'normal') return null;
  return (
    <span className={clsx('inline-flex rounded px-1.5 py-0.5 text-[11px] font-bold', isCritical(flag) ? 'bg-blood text-white' : flag === 'abnormal' ? 'bg-blood-50 text-blood' : 'bg-amber-50 text-amber')}>
      {LABEL[flag]}
    </span>
  );
}

export default function ResultsView({ items }: { items: OrderItem[] }) {
  return (
    <div className="space-y-5">
      {items.map((it) => (
        <div key={it._id}>
          <h3 className="mb-2 text-sm font-bold text-teal-700">{it.name}</h3>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="tbl min-w-[520px]">
              <thead>
                <tr><th>Parameter</th><th>Result</th><th>Unit</th><th>Reference range</th><th>Flag</th></tr>
              </thead>
              <tbody>
                {it.results.map((r) => {
                  const bad = r.flag && r.flag !== 'normal';
                  return (
                    <tr key={r._id}>
                      <td>{r.name}</td>
                      <td className={clsx('num font-medium', bad && (isCritical(r.flag) ? 'font-bold text-blood' : 'text-blood'))}>{r.value || '-'}</td>
                      <td className="text-muted">{r.unit}</td>
                      <td className="num text-muted">{rangeText(r)}</td>
                      <td><FlagBadge flag={r.flag} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

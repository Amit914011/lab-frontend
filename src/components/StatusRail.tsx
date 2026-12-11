import clsx from 'clsx';
import type { OrderStatus } from '@/types';
import { PIPELINE, STATUS_LABEL } from '@/lib/utils';

// The order journey drawn as a rack of test tubes: each tube fills as the sample moves through the lab
export default function StatusRail({ status, compact }: { status: OrderStatus; compact?: boolean }) {
  if (status === 'cancelled') {
    return <span className="rounded-full bg-blood-50 px-2.5 py-0.5 text-xs font-semibold text-blood">Cancelled</span>;
  }
  const idx = PIPELINE.findIndex((p) => p.key === status);
  const finished = status === 'delivered';

  return (
    <ol className="flex items-end gap-1.5" aria-label={`Progress: ${STATUS_LABEL[status]}`}>
      {PIPELINE.map((p, i) => {
        const done = finished || i < idx;
        const current = !finished && i === idx;
        const fill = done ? 100 : current ? 55 : 0;
        const color = current ? (status === 'approved' ? 'bg-leaf' : 'bg-amber') : 'bg-teal';
        return (
          <li key={p.key} className="flex flex-col items-center gap-1" title={p.label}>
            <span
              className={clsx(
                'relative block overflow-hidden rounded-b-full rounded-t-[3px] border-2 bg-white',
                compact ? 'h-6 w-3' : 'h-10 w-5',
                done || current ? 'border-ink/40' : 'border-ink/15',
                current && 'tube-current'
              )}
            >
              <span className={clsx('absolute inset-x-0 bottom-0 transition-all duration-500', color)} style={{ height: `${fill}%` }} />
            </span>
            {!compact && <span className={clsx('text-[10px] font-medium', current ? 'text-ink' : 'text-muted')}>{p.label}</span>}
          </li>
        );
      })}
    </ol>
  );
}

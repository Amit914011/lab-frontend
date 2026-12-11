'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { Bell, CheckCheck, CheckCircle2, Info, Mail, MailOpen, Siren, Trash2, TriangleAlert, X } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';
import { timeAgo } from '@/lib/utils';
import type { AppNotification } from '@/types';
import Popover from './Popover';

const ICON = { info: Info, success: CheckCircle2, warning: TriangleAlert, critical: Siren } as const;
const TONE = {
  info: 'bg-sky-50 text-sky',
  success: 'bg-leaf-50 text-leaf',
  warning: 'bg-amber-50 text-amber',
  critical: 'bg-blood-50 text-blood',
} as const;

function IconBtn({ label, onClick, children, danger, active }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean; active?: boolean }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={clsx('flex h-8 w-8 items-center justify-center rounded-lg transition-all active:scale-90', danger ? 'text-blood hover:bg-blood-50' : 'text-ink-600 hover:bg-teal/10', active && 'bg-teal/15 text-teal-700')}
    >
      {children}
    </button>
  );
}

export function NotificationItem({ n, onOpen, i }: { n: AppNotification; onOpen: (n: AppNotification) => void; i: number }) {
  const { toggleRead, remove } = useSocket();
  const Icon = ICON[n.type];
  return (
    <li className="slide-up group relative" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} data-no-reveal>
      <div className={clsx('flex items-start gap-3 border-b border-line/50 px-4 py-3 transition-colors hover:bg-teal/[0.07]', !n.isRead && 'bg-teal/[0.06]')}>
        <button className="flex min-w-0 flex-1 items-start gap-3 text-left" onClick={() => onOpen(n)}>
          <span className={clsx('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', TONE[n.type])}><Icon className="h-[18px] w-[18px]" /></span>
          <span className="min-w-0 flex-1">
            <span className={clsx('block text-sm', n.isRead ? 'font-medium' : 'font-bold')}>
              {!n.isRead && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-teal align-middle" />}
              {n.title}
            </span>
            {n.message && <span className="block truncate text-xs text-muted">{n.message}</span>}
            <span className="text-[11px] text-muted">{timeAgo(n.createdAt)}</span>
          </span>
        </button>
        <div className="flex shrink-0 gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <IconBtn label={n.isRead ? 'Mark as unread' : 'Mark as read'} onClick={() => toggleRead(n._id)}>{n.isRead ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}</IconBtn>
          <IconBtn label="Delete" danger onClick={() => remove(n._id)}><X className="h-4 w-4" /></IconBtn>
        </div>
      </div>
    </li>
  );
}

export default function NotificationMenu() {
  const { notifications, unread, markRead, markAllRead, removeAll } = useSocket();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [sure, setSure] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  useEffect(() => { if (!open) { setSure(false); setFilter('all'); } }, [open]);

  const shown = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const openItem = (n: AppNotification) => {
    if (!n.isRead) markRead(n._id);
    close();
    if (n.link) router.push(n.link);
  };

  return (
    <>
      <button ref={btn} className={clsx('relative flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-all hover:bg-teal/10 active:scale-95', open && 'bg-teal/15')} aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell className={clsx('h-5 w-5', unread > 0 && 'origin-top animate-[wiggle_1.2s_ease-in-out_1]')} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center">
            <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-blood/60" />
            <span className="num relative min-w-[18px] rounded-full bg-blood px-1 text-center text-[11px] font-semibold text-white">{unread > 99 ? '99+' : unread}</span>
          </span>
        )}
      </button>

      <Popover open={open} onClose={close} anchorRef={btn} label="Notifications">
        <div className="flex items-center justify-between gap-2 border-b border-line/60 px-4 py-3">
          <div>
            <p className="text-sm font-bold">Notifications</p>
            <p className="text-xs text-muted">{unread > 0 ? `${unread} unread` : 'All caught up'}</p>
          </div>
          <div className="flex items-center gap-1">
            <IconBtn label="Show unread only" active={filter === 'unread'} onClick={() => setFilter((f) => (f === 'unread' ? 'all' : 'unread'))}><Mail className="h-4 w-4" /></IconBtn>
            <IconBtn label="Mark all as read" onClick={markAllRead}><CheckCheck className="h-[18px] w-[18px]" /></IconBtn>
            {sure ? (
              <button className="flex h-8 items-center gap-1 rounded-lg bg-blood px-2 text-xs font-semibold text-white" onClick={() => { removeAll(); setSure(false); }}><Trash2 className="h-3.5 w-3.5" /> Clear all?</button>
            ) : (
              <IconBtn label="Delete all" danger onClick={() => notifications.length && setSure(true)}><Trash2 className="h-4 w-4" /></IconBtn>
            )}
          </div>
        </div>

        <div className="flex gap-1 px-4 pt-3">
          {(['all', 'unread'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={clsx('rounded-full px-3 py-1 text-xs font-semibold transition-colors', filter === f ? 'bg-ink text-white' : 'bg-white/70 text-muted ring-1 ring-line hover:text-ink')}>
              {f === 'all' ? `All ${notifications.length}` : `Unread ${unread}`}
            </button>
          ))}
        </div>

        <ul className="mt-2 max-h-[min(24rem,calc(100dvh-16rem))] overflow-y-auto">
          {shown.length === 0 && (
            <li className="flex flex-col items-center px-6 py-10 text-center" data-no-reveal>
              <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal"><Bell className="h-6 w-6" /></span>
              <p className="text-sm font-semibold">{filter === 'unread' ? 'No unread notifications' : 'Nothing here yet'}</p>
              <p className="text-xs text-muted">Sample, report and payment updates appear here live.</p>
            </li>
          )}
          {shown.slice(0, 30).map((n, i) => <NotificationItem key={n._id} n={n} i={i} onOpen={openItem} />)}
        </ul>

        <button className="block w-full border-t border-line/60 px-4 py-3 text-center text-sm font-semibold text-teal transition-colors hover:bg-teal/[0.07]" onClick={() => { close(); router.push('/notifications'); }}>
          Open notifications page
        </button>
      </Popover>
    </>
  );
}

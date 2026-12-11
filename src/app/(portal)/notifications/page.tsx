'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';
import { NotificationItem } from '@/components/NotificationMenu';
import { Button, EmptyState, PageHeader } from '@/components/ui';
import type { AppNotification } from '@/types';

export default function NotificationsPage() {
  const { notifications, unread, markRead, markAllRead, removeAll } = useSocket();
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [sure, setSure] = useState(false);

  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3500); return () => clearTimeout(t); }, [sure]);

  const shown = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;
  const open = (n: AppNotification) => {
    if (!n.isRead) markRead(n._id);
    if (n.link) router.push(n.link);
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="New ones appear here the moment they happen. Click one to open it."
        actions={
          <>
            <Button variant="secondary" disabled={unread === 0} onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark all read</Button>
            {sure ? (
              <Button variant="danger" onClick={() => { removeAll(); setSure(false); }}><Trash2 className="h-4 w-4" /> Yes, delete all</Button>
            ) : (
              <Button variant="secondary" className="text-blood" disabled={notifications.length === 0} onClick={() => setSure(true)}><Trash2 className="h-4 w-4" /> Delete all</Button>
            )}
          </>
        }
      />
      <div className="mb-3 flex gap-2" data-reveal>
        {(['all', 'unread'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={clsx('rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors', filter === f ? 'bg-ink text-white' : 'bg-white/70 text-muted ring-1 ring-line hover:text-ink')}>
            {f === 'all' ? `All (${notifications.length})` : `Unread (${unread})`}
          </button>
        ))}
      </div>
      <div className="card overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState title={filter === 'unread' ? 'No unread notifications' : 'You are all caught up'} text="Report updates, new samples and payments will show up here." action={<Bell className="h-5 w-5 text-teal" />} />
        ) : (
          <ul>{shown.map((n, i) => <NotificationItem key={n._id} n={n} i={i} onOpen={open} />)}</ul>
        )}
      </div>
    </>
  );
}

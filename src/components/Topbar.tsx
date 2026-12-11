'use client';

import clsx from 'clsx';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';
import LiveClock from './LiveClock';
import NotificationMenu from './NotificationMenu';
import UserMenu from './UserMenu';

export default function Topbar({ collapsed, onToggleCollapse, onOpenDrawer }: { collapsed: boolean; onToggleCollapse: () => void; onOpenDrawer: () => void }) {
  const { connected } = useSocket();
  const click = () => (window.matchMedia('(min-width: 1024px)').matches ? onToggleCollapse() : onOpenDrawer());

  return (
    <header className="glass relative z-20 flex h-[68px] shrink-0 items-center justify-between gap-3 rounded-[1.75rem] px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={click} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/70 text-ink ring-1 ring-line/80 transition-all hover:bg-white hover:shadow-md active:scale-90">
          <Menu className="h-5 w-5 lg:hidden" />
          <span className="hidden lg:block">
            <PanelLeftClose className={clsx('absolute inset-0 m-auto h-5 w-5 transition-all duration-300', collapsed ? 'rotate-90 scale-50 opacity-0' : 'opacity-100')} />
            <PanelLeftOpen className={clsx('absolute inset-0 m-auto h-5 w-5 transition-all duration-300', collapsed ? 'opacity-100' : '-rotate-90 scale-50 opacity-0')} />
          </span>
        </button>
        <LiveClock />
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className={clsx('hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:flex', connected ? 'bg-leaf-50 text-leaf' : 'bg-slate-100 text-muted')} title={connected ? 'Live updates are on' : 'Reconnecting...'}>
          <span className="relative flex h-2 w-2">
            {connected && <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-leaf/70" />}
            <span className={clsx('relative inline-flex h-2 w-2 rounded-full', connected ? 'bg-leaf' : 'bg-slate-400')} />
          </span>
          {connected ? 'Live' : 'Offline'}
        </span>
        <NotificationMenu />
        <UserMenu />
      </div>
    </header>
  );
}

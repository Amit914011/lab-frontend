'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { LogOut, X } from 'lucide-react';
import { navFor } from '@/lib/nav';
import { ROLE_LABEL } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { usePresence } from '@/hooks/usePresence';
import { LAB_NAME, LogoMark } from './Logo';

function Panel({ collapsed, onNavigate, onClose }: { collapsed: boolean; onNavigate?: () => void; onClose?: () => void }) {
  const { user, logout } = useAuth();
  const { unread } = useSocket();
  const path = usePathname();
  if (!user) return null;

  const items = navFor(user.role);
  const active = (href: string) => {
    if (href === '/orders') return path === '/orders' || (path.startsWith('/orders/') && !path.startsWith('/orders/new'));
    return path === href || path.startsWith(`${href}/`);
  };

  return (
    <>
      <div className={clsx('flex items-center gap-3 px-4 pb-3 pt-5', collapsed && 'justify-center px-0')}>
        <LogoMark size={38} />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight text-white">{LAB_NAME}</p>
            <p className="text-xs text-teal-100/70">Lab management</p>
          </div>
        )}
        {onClose && <button onClick={onClose} aria-label="Close menu" className="rounded-lg p-2 text-white/70 hover:bg-white/10"><X className="h-5 w-5" /></button>}
      </div>

      {/* scrolls inside the card; the thin bar is styled to sit within the rounded edge */}
      <nav className="nav-scroll min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-3 py-2" aria-label="Main">
        {items.map((n) => {
          const isActive = active(n.href);
          return (
            <Link
              key={n.href + n.label}
              href={n.href}
              onClick={onNavigate}
              title={collapsed ? n.label : undefined}
              aria-label={n.label}
              className={clsx(
                'group relative flex items-center gap-3 rounded-2xl py-2.5 text-sm font-medium transition-all duration-200',
                collapsed ? 'justify-center px-0' : 'px-3',
                isActive ? 'bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-10px_rgba(14,140,138,0.9)]' : 'text-white/70 hover:bg-white/[0.07] hover:text-white'
              )}
            >
              {isActive && <span className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-[#4FE0D8]" />}
              <span className="relative">
                <n.icon className={clsx('h-[19px] w-[19px] shrink-0 transition-transform duration-200 group-hover:scale-110', isActive && 'text-[#7CEBE4]')} />
                {collapsed && n.href === '/notifications' && unread > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-blood ring-2 ring-ink" />}
              </span>
              {!collapsed && <span className="flex-1 truncate">{n.label}</span>}
              {!collapsed && n.href === '/notifications' && unread > 0 && <span className="num rounded-full bg-blood px-1.5 text-[11px] font-semibold text-white">{unread}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3">
        <div className={clsx('flex items-center gap-3 rounded-2xl bg-white/[0.07] p-2', collapsed && 'flex-col gap-2 px-1')}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal to-teal-700 text-sm font-bold text-white">{user.name.charAt(0)}</div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-white/60">{ROLE_LABEL[user.role]}</p>
            </div>
          )}
          <button onClick={logout} aria-label="Log out" title="Log out" className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </>
  );
}

export default function Sidebar({ collapsed, drawerOpen, onCloseDrawer }: { collapsed: boolean; drawerOpen: boolean; onCloseDrawer: () => void }) {
  const { mounted, closing } = usePresence(drawerOpen, 220);
  const path = usePathname();

  useEffect(() => { onCloseDrawer(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <aside className={clsx('glass-dark hidden shrink-0 flex-col overflow-hidden rounded-[1.75rem] transition-[width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] lg:flex', collapsed ? 'w-[82px]' : 'w-[17rem]')}>
        <Panel collapsed={collapsed} />
      </aside>

      {mounted && (
        <div className="lg:hidden">
          <div className={clsx('fixed inset-0 z-[60] bg-ink/45 backdrop-blur-sm', closing ? 'fade-out' : 'fade-in')} onClick={onCloseDrawer} />
          <aside
            className="glass-dark fixed bottom-2 left-2 top-2 z-[70] flex w-[min(19rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-[1.75rem] transition-transform duration-[220ms] ease-out"
            style={{ transform: closing || !drawerOpen ? 'translateX(-110%)' : 'translateX(0)' }}
          >
            <Panel collapsed={false} onNavigate={onCloseDrawer} onClose={onCloseDrawer} />
          </aside>
        </div>
      )}
    </>
  );
}

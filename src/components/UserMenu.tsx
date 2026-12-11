'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { BadgeCheck, Briefcase, KeyRound, LogOut, Mail, Phone, Radio, Settings2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { dashboardService } from '@/services/dashboard.service';
import { navFor, QUICK_LINKS } from '@/lib/nav';
import { fmtDateTime, ROLE_LABEL } from '@/lib/utils';
import type { DashboardPatient, DashboardStaff } from '@/types';
import Popover from './Popover';

interface Counter { label: string; value: number; href: string; tone: string }

// what this person has waiting right now (numbers come from the cached dashboard API)
function counters(role: string, d: DashboardStaff | DashboardPatient): Counter[] {
  if (d.role === 'patient') {
    return [
      { label: 'Reports ready', value: d.ready, href: '/orders', tone: 'text-leaf' },
      { label: 'In progress', value: d.inProgress, href: '/orders', tone: 'text-amber' },
    ];
  }
  const c = (s: keyof DashboardStaff['byStatus']) => d.byStatus[s] || 0;
  if (role === 'receptionist') return [
    { label: 'Collect sample', value: c('registered'), href: '/queue/collection', tone: 'text-sky' },
    { label: 'Reports to hand over', value: c('approved'), href: '/queue/ready', tone: 'text-leaf' },
  ];
  if (role === 'technician') return [
    { label: 'To receive', value: c('sample_collected'), href: '/queue/lab', tone: 'text-sky' },
    { label: 'In testing', value: c('processing'), href: '/queue/lab', tone: 'text-amber' },
  ];
  if (role === 'doctor') return [
    { label: 'To approve', value: c('pending_approval'), href: '/queue/approval', tone: 'text-[#6B3FA0]' },
    { label: 'Critical', value: d.criticalPending, href: '/queue/approval', tone: 'text-blood' },
  ];
  return [
    { label: 'To approve', value: c('pending_approval'), href: '/queue/approval', tone: 'text-[#6B3FA0]' },
    { label: 'Orders today', value: d.todayOrders, href: '/orders', tone: 'text-teal-700' },
  ];
}

export default function UserMenu() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<DashboardStaff | DashboardPatient | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (open) dashboardService.summary().then(setData).catch(() => {});
  }, [open]);

  if (!user) return null;
  const links = QUICK_LINKS[user.role].map((h) => navFor(user.role).find((n) => n.href === h)).filter(Boolean) as ReturnType<typeof navFor>;
  const stats = data ? counters(user.role, data) : null;

  return (
    <>
      <button ref={btn} onClick={() => setOpen((o) => !o)} aria-label="Open my profile" aria-expanded={open} className={clsx('group flex items-center gap-2 rounded-xl p-1 pr-1 transition-all hover:bg-teal/10 active:scale-95 sm:pr-3', open && 'bg-teal/15')}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-ink-600 to-ink text-sm font-bold text-white shadow-md">{user.name.charAt(0)}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-[120px] truncate text-[13px] font-semibold">{user.name}</span>
          <span className="block text-[11px] text-muted">{ROLE_LABEL[user.role]}</span>
        </span>
      </button>

      <Popover open={open} onClose={close} anchorRef={btn} width={340} label="My profile">
        <div className="relative overflow-hidden bg-gradient-to-br from-ink to-[#0C5663] px-5 pb-5 pt-5 text-white">
          <span className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-teal/40 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="slide-up flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-2xl font-bold ring-1 ring-white/30">{user.name.charAt(0)}</span>
            <div className="min-w-0 slide-up" style={{ animationDelay: '60ms' }}>
              <p className="truncate text-base font-bold">{user.name}</p>
              <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold"><BadgeCheck className="h-3.5 w-3.5" />{ROLE_LABEL[user.role]}</span>
            </div>
          </div>
          <p className="relative mt-3 flex items-center gap-1.5 text-xs text-white/70"><Radio className={clsx('h-3.5 w-3.5', connected ? 'text-[#5EE0B0]' : 'text-white/40')} />{connected ? 'Live updates are on' : 'Reconnecting...'} · Signed in {fmtDateTime(user.lastLoginAt)}</p>
        </div>

        <dl className="space-y-2 px-5 pt-4 text-sm">
          {[
            [Mail, user.email], [Phone, user.phone], [Briefcase, user.designation], [BadgeCheck, user.registrationNo && `Reg. ${user.registrationNo}`],
          ].filter(([, v]) => v).map(([Icon, v], i) => {
            const I = Icon as typeof Mail;
            return <div key={i} className="slide-up flex items-center gap-2.5 text-ink-600" style={{ animationDelay: `${120 + i * 40}ms` }} data-no-reveal><I className="h-4 w-4 shrink-0 text-muted" /><span className="truncate">{v as string}</span></div>;
          })}
        </dl>

        <div className="grid grid-cols-2 gap-2 px-5 pt-4">
          {(stats || [null, null]).map((s, i) => (
            <Link key={i} href={s?.href || '#'} onClick={close} className="slide-up rounded-2xl bg-white/80 p-3 ring-1 ring-line/70 transition-all hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: `${260 + i * 50}ms` }}>
              {s ? (<><p className={clsx('num text-2xl font-semibold', s.tone)}>{s.value}</p><p className="text-xs text-muted">{s.label}</p></>) : (<><div className="h-7 w-10 animate-pulse rounded bg-slate-200" /><div className="mt-1.5 h-3 w-20 animate-pulse rounded bg-slate-100" /></>)}
            </Link>
          ))}
        </div>

        <div className="px-5 pt-4">
          <p className="mb-2 text-xs font-semibold text-muted">Go to</p>
          <div className="grid grid-cols-2 gap-2">
            {links.map((l, i) => (
              <Link key={l.href + l.label} href={l.href} onClick={close} className="slide-up flex items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors hover:bg-teal/10" style={{ animationDelay: `${340 + i * 40}ms` }}>
                <l.icon className="h-4 w-4 text-teal" /><span className="truncate">{l.label}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-line/60 p-3">
          <Link href="/account" onClick={close} className="btn btn-secondary flex-1">
            {user.mustChangePassword ? <KeyRound className="h-4 w-4 text-amber" /> : <Settings2 className="h-4 w-4" />}
            {user.mustChangePassword ? 'Change password' : 'My account'}
          </Link>
          <button className="btn btn-danger" onClick={logout}><LogOut className="h-4 w-4" /> Log out</button>
        </div>
      </Popover>
    </>
  );
}

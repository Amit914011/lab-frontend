'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, TriangleAlert, X } from 'lucide-react';
import type { OrderStatus } from '@/types';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/utils';
import { usePresence } from '@/hooks/usePresence';
import LabLoader, { Rotor } from './LabLoader';

export function Spinner({ className }: { className?: string }) {
  return <Rotor className={clsx('h-5 w-5 text-teal', className)} />;
}

export function PageLoader({ label = 'Loading lab data' }: { label?: string }) {
  return (
    <div className="flex h-64 items-center justify-center">
      <LabLoader size={84} label={label} />
    </div>
  );
}

export function FullScreenLoader() {
  return (
    <div className="flex h-[100dvh] items-center justify-center">
      <LabLoader size={120} label="Preparing your lab" />
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3" data-reveal>
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className, bodyClass }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={clsx('card', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-2 border-b border-line/60 px-4 py-3">
          {title && <h2 className="text-sm font-bold text-ink">{title}</h2>}
          {action}
        </header>
      )}
      <div className={clsx('p-4', bodyClass)}>{children}</div>
    </section>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

// Rendered through a portal: the content card uses backdrop-filter, which would otherwise trap a fixed overlay inside it
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const { mounted, closing } = usePresence(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(
    <div className={clsx('fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-ink/45 p-3 backdrop-blur-sm sm:items-center sm:p-4', closing ? 'fade-out' : 'fade-in')} onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx('glass-pop my-4 w-full rounded-3xl', wide ? 'max-w-3xl' : 'max-w-lg', closing ? 'pop-out' : 'pop-in')}
        style={{ transformOrigin: 'center' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-line/60 px-5 py-3.5">
          <h2 className="text-base font-bold">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-muted transition hover:bg-slate-100 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

// Used for every delete. `requireText` makes the user type a word (for example the patient ID) before the button unlocks.
export function ConfirmDialog({ open, title, children, confirmLabel = 'Delete', requireText, loading, onConfirm, onClose }: { open: boolean; title: string; children: React.ReactNode; confirmLabel?: string; requireText?: string; loading?: boolean; onConfirm: () => void; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  useEffect(() => { if (!open) setTyped(''); }, [open]);
  const locked = !!requireText && typed.trim() !== requireText;
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blood-50 text-blood"><TriangleAlert className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1 text-sm text-ink-600">{children}</div>
      </div>
      {requireText && (
        <label className="mt-4 block">
          <span className="label">Type <span className="num font-bold text-ink">{requireText}</span> to confirm</span>
          <input className="input num" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
        </label>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Keep it</Button>
        <Button variant="danger" loading={loading} disabled={locked} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center" data-reveal>
      <div className="relative mb-3 flex h-14 w-9 items-end overflow-hidden rounded-b-full rounded-t-[4px] border-2 border-ink/20 bg-white/70">
        <div className="h-1/3 w-full bg-gradient-to-b from-teal-100 to-teal/40" />
      </div>
      <p className="font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_TONE[status])}>{STATUS_LABEL[status]}</span>;
}

export function Badge({ tone = 'slate', children }: { tone?: 'slate' | 'teal' | 'amber' | 'red' | 'green' | 'sky'; children: React.ReactNode }) {
  const map = {
    slate: 'bg-slate-100 text-slate-700',
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber',
    red: 'bg-blood-50 text-blood',
    green: 'bg-leaf-50 text-leaf',
    sky: 'bg-sky-50 text-sky',
  };
  return <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', map[tone])}>{children}</span>;
}

export function PayBadge({ status }: { status: 'unpaid' | 'partial' | 'paid' }) {
  return <Badge tone={status === 'paid' ? 'green' : status === 'partial' ? 'amber' : 'red'}>{status === 'paid' ? 'Paid' : status === 'partial' ? 'Part paid' : 'Unpaid'}</Badge>;
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-line/60 px-4 py-3 text-sm">
      <span className="text-muted">Page {page} of {pages}</span>
      <div className="flex gap-2">
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="h-4 w-4" /> Previous</button>
        <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next <ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export function Button({ loading, children, className, variant = 'primary', size, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; size?: 'sm' }) {
  return (
    <button {...rest} disabled={rest.disabled || loading} className={clsx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className)}>
      {loading && <Rotor className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="rounded-xl border border-blood/30 bg-blood-50/90 p-4 text-sm text-blood" role="alert">
      {message}
      {retry && <button className="ml-3 font-semibold underline" onClick={retry}>Try again</button>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = 'teal' }: { label: string; value: React.ReactNode; hint?: string; tone?: 'teal' | 'amber' | 'red' | 'sky' }) {
  const bar = { teal: 'from-teal to-teal-600', amber: 'from-amber to-[#a87008]', red: 'from-[#D6493F] to-blood', sky: 'from-sky to-[#1d6290]' }[tone];
  return (
    <div className="card relative overflow-hidden p-4 pl-5" data-reveal>
      <span className={clsx('absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b', bar)} />
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="num mt-1 text-2xl font-semibold text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

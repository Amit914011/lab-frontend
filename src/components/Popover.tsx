'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { usePresence } from '@/hooks/usePresence';

// A floating card that opens under a header button. Portalled to <body> so the glass header cannot clip it.
export default function Popover({ open, onClose, anchorRef, children, width = 416, label }: { open: boolean; onClose: () => void; anchorRef: RefObject<HTMLElement>; children: React.ReactNode; width?: number; label: string }) {
  const { mounted, closing } = usePresence(open, 150);
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 76, right: 12, mobile: false });

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = anchorRef.current?.getBoundingClientRect();
      if (!r) return;
      setPos({ top: r.bottom + 18, right: Math.max(12, window.innerWidth - r.right), mobile: window.innerWidth < 640 });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open, onClose, anchorRef]);

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-label={label}
      className={clsx('glass-pop fixed z-[80] overflow-hidden rounded-3xl', closing ? 'pop-out' : 'pop-in')}
      style={pos.mobile ? { top: pos.top, left: 12, right: 12 } : { top: pos.top, right: pos.right, width }}
    >
      {children}
    </div>,
    document.body
  );
}

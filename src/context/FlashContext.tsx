'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

type Flash = { id: number; kind: 'ok' | 'fail'; text: string };
const FlashContext = createContext<{ ok: (t: string) => void; fail: (t: string) => void } | null>(null);

export function FlashProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Flash[]>([]);
  const push = useCallback((kind: Flash['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, kind, text }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), kind === 'fail' ? 6000 : 3000);
  }, []);
  const value = useMemo(() => ({ ok: (t: string) => push('ok', t), fail: (t: string) => push('fail', t) }), [push]);

  return (
    <FlashContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
        {items.map((f) => (
          <div key={f.id} className={`toast-in pointer-events-auto flex max-w-lg items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg ${f.kind === 'ok' ? 'bg-ink' : 'bg-blood'}`}>
            {f.kind === 'ok' ? <CheckCircle2 className="h-4 w-4 text-teal-100" /> : <XCircle className="h-4 w-4" />}
            {f.text}
          </div>
        ))}
      </div>
    </FlashContext.Provider>
  );
}

export const useFlash = () => {
  const ctx = useContext(FlashContext);
  if (!ctx) throw new Error('useFlash must be used inside FlashProvider');
  return ctx;
};

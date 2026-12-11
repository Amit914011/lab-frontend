'use client';

import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';

// Full date and a ticking clock. Only this small component re-renders every second.
export default function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!now) return <div className="h-10 w-44" aria-hidden="true" />;

  const longDate = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

  return (
    <div className="flex items-center gap-2.5" aria-label={`${longDate}, ${time}`}>
      <span className="hidden h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal to-teal-600 text-white shadow-[0_6px_14px_-6px_rgba(14,140,138,0.8)] sm:flex">
        <CalendarDays className="h-5 w-5" />
      </span>
      <div className="leading-tight">
        <p className="hidden text-[13px] font-semibold text-ink md:block">{longDate}</p>
        <p className="text-[13px] font-semibold text-ink md:hidden">{shortDate}</p>
        <p className="num text-xs uppercase text-muted">{time}</p>
      </div>
    </div>
  );
}

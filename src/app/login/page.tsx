'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LAB_NAME, LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui';

const DEMOS = [
  { label: 'Admin', id: 'admin@lab.com', pw: 'Admin@123' },
  { label: 'Receptionist', id: 'reception@lab.com', pw: 'Reception@123' },
  { label: 'Technician', id: 'tech@lab.com', pw: 'Tech@123' },
  { label: 'Doctor', id: 'doctor@lab.com', pw: 'Doctor@123' },
  { label: 'Patient', id: '9876543210', pw: 'Patient@123' },
];

// a rack of tubes that fill up, one after another
function TubeRack() {
  const tubes = [
    { x: 14, fill: 0.82, c: '#E8584D' },
    { x: 66, fill: 0.55, c: '#E0A21A' },
    { x: 118, fill: 0.7, c: '#2FD0C8' },
    { x: 170, fill: 0.4, c: '#4AA3DB' },
    { x: 222, fill: 0.9, c: '#E8584D' },
  ];
  return (
    <svg viewBox="0 0 270 190" className="w-full max-w-sm" aria-hidden="true">
      {tubes.map((t, i) => {
        const top = 18, h = 120, liquid = h * t.fill;
        return (
          <g key={t.x}>
            <clipPath id={`rack${i}`}><path d={`M${t.x} ${top}h32v${h - 16}a16 16 0 0 1-32 0z`} /></clipPath>
            <g clipPath={`url(#rack${i})`}>
              <rect className="bar-grow" style={{ transformBox: 'fill-box', animationDelay: `${i * 220}ms`, animationDuration: '1.4s' }} x={t.x} y={top + h - liquid} width="32" height={liquid + 16} fill={t.c} opacity=".92" />
              <circle className="lab-bubble" cx={t.x + 11} cy={top + h - 10} r="2.2" fill="#fff" style={{ animationDelay: `${i * 0.5}s` }} />
              <circle className="lab-bubble" cx={t.x + 21} cy={top + h - 4} r="1.8" fill="#fff" style={{ animationDelay: `${i * 0.5 + 1}s` }} />
            </g>
            <path d={`M${t.x} ${top}h32v${h - 16}a16 16 0 0 1-32 0z`} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
            <rect x={t.x - 3} y={top - 7} width="38" height="8" rx="3" fill="#fff" fillOpacity=".75" />
            <path d={`M${t.x + 7} ${top + 8}v50`} stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      })}
      <rect x="4" y="112" width="262" height="14" rx="5" fill="#fff" fillOpacity=".2" />
      <rect x="4" y="146" width="262" height="14" rx="5" fill="#fff" fillOpacity=".12" />
    </svg>
  );
}

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const showDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== 'false';

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [loading, user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(identifier, password);
      router.replace('/dashboard');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] gap-3 p-2 sm:p-3 lg:gap-4 lg:p-4">
      <section className="glass-dark page-enter relative hidden flex-1 flex-col justify-between overflow-hidden rounded-[2rem] p-12 text-white lg:flex">
        <span className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-teal/40 blur-3xl" aria-hidden="true" />
        <span className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-sky/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <LogoMark size={40} />
          <span className="text-lg font-bold">{LAB_NAME}</span>
        </div>
        <div className="relative">
          <TubeRack />
          <h1 className="mt-8 max-w-md text-4xl font-bold leading-tight">Every sample followed from the counter to the printed report.</h1>
          <p className="mt-4 max-w-md text-teal-100/80">Registration, testing, doctor approval and delivery in one place. Everyone sees the same status the moment it changes.</p>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-white/60"><ShieldCheck className="h-4 w-4" /> Patient data is protected. Every action is recorded in the audit log.</p>
      </section>

      <section className="glass flex flex-1 items-center justify-center rounded-[2rem] p-5 sm:p-8">
        <div className="page-enter w-full max-w-sm" style={{ animationDelay: '120ms' }}>
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark />
            <span className="font-bold">{LAB_NAME}</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
          <p className="mt-1 text-sm text-muted">Staff sign in with email. Patients use the mobile number given at the lab.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block">
              <span className="label">Email or mobile number</span>
              <input className="input py-2.5" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required autoFocus />
            </label>
            <label className="block">
              <span className="label">Password</span>
              <div className="relative">
                <input className="input py-2.5 pr-10" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:text-ink">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
            {error && <p className="fade-in rounded-xl bg-blood-50 px-3 py-2 text-sm text-blood" role="alert">{error}</p>}
            <Button className="w-full py-3 text-base" loading={busy}>{busy ? 'Signing in' : 'Sign in'}</Button>
          </form>

          {showDemo && (
            <div className="mt-8 rounded-2xl border border-dashed border-line bg-white/50 p-4">
              <p className="text-xs font-semibold text-muted">Demo logins (click to fill)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {DEMOS.map((d) => (
                  <button key={d.label} type="button" className="btn btn-secondary btn-sm" onClick={() => { setIdentifier(d.id); setPassword(d.pw); }}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

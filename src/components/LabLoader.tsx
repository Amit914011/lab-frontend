import clsx from 'clsx';

// Test tube that fills with liquid while bubbles rise: the loader for the whole app
export default function LabLoader({ size = 88, label, className }: { size?: number; label?: string; className?: string }) {
  const uid = 'tube' + size;
  return (
    <div className={clsx('flex flex-col items-center gap-3', className)} role="status" aria-live="polite">
      <svg width={size * 0.7} height={size} viewBox="0 0 64 92" aria-hidden="true">
        <defs>
          <clipPath id={`${uid}-clip`}>
            <path d="M20 9 V68 a12 12 0 0 0 24 0 V9 Z" />
          </clipPath>
          <linearGradient id={`${uid}-liq`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3FD0C9" />
            <stop offset="1" stopColor="#0E8C8A" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="86" rx="16" ry="3" fill="#0B2B3C" opacity="0.12" />
        <g clipPath={`url(#${uid}-clip)`}>
          <rect x="18" y="6" width="28" height="80" fill="#fff" opacity="0.55" />
          <g className="lab-liquid">
            <g className="lab-wave-2" opacity="0.55">
              <path d="M-40 20 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V110 H-40 Z" fill="#7AD7F0" />
            </g>
            <g className="lab-wave">
              <path d="M-40 23 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V110 H-40 Z" fill={`url(#${uid}-liq)`} />
            </g>
            <circle className="lab-bubble" cx="27" cy="66" r="2" fill="#fff" style={{ animationDelay: '0s' }} />
            <circle className="lab-bubble" cx="35" cy="70" r="1.6" fill="#fff" style={{ animationDelay: '0.7s' }} />
            <circle className="lab-bubble" cx="39" cy="64" r="2.2" fill="#fff" style={{ animationDelay: '1.3s' }} />
          </g>
        </g>
        <path d="M20 9 V68 a12 12 0 0 0 24 0 V9" fill="none" stroke="#0B2B3C" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="15" y="4" width="34" height="6" rx="3" fill="#0B2B3C" fillOpacity="0.75" />
        <path d="M24 18 V60" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {label && <p className="lab-dots text-sm font-semibold text-ink-600">{label}</p>}
    </div>
  );
}

// small inline loader: a centrifuge rotor
export function Rotor({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={clsx('rotor h-4 w-4', className)} aria-label="Loading" role="img">
      {[0, 90, 180, 270].map((deg, i) => (
        <rect key={deg} x="10.4" y="1.5" width="3.2" height="8" rx="1.6" fill="currentColor" opacity={1 - i * 0.22} transform={`rotate(${deg} 12 12)`} />
      ))}
    </svg>
  );
}

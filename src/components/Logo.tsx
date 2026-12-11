export const LAB_NAME = process.env.NEXT_PUBLIC_LAB_NAME || 'CityCare Diagnostics';

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0E8C8A" />
      <path d="M12 6h8v2h-1v9.2a4 4 0 1 1-6 0V8h-1V6z" fill="#fff" fillOpacity=".25" />
      <path d="M13.2 17.6c.9-.7 1.9-.7 2.8 0s1.9.7 2.8 0V19a2.8 2.8 0 0 1-5.6 0v-1.4z" fill="#fff" />
      <path d="M12 6h8v2h-1v9.2a4 4 0 1 1-6 0V8h-1V6z" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

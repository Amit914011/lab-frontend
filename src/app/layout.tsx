import type { Metadata, Viewport } from 'next';
import './globals.css';
import Providers from './providers';

export const metadata: Metadata = {
  title: { default: 'Lab Management System', template: '%s | Lab Management' },
  description: 'Pathology lab management: registration, sample tracking, reports and billing.',
};

export const viewport: Viewport = { themeColor: '#0B2B3C', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="aurora" aria-hidden="true">
          <span className="orb left-[-6rem] top-[-4rem] h-[26rem] w-[26rem] bg-teal/50" />
          <span className="orb bottom-[-8rem] right-[-4rem] h-[30rem] w-[30rem] bg-sky/40" style={{ animationDelay: '-8s' }} />
          <span className="orb right-[28%] top-[34%] h-[16rem] w-[16rem] bg-blood/15" style={{ animationDelay: '-14s' }} />
        </div>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

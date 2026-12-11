'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import { FullScreenLoader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useReveal } from '@/hooks/useReveal';
import { canOpen } from '@/lib/nav';

const KEY = 'lab_sidebar_collapsed';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useReveal(scroller);

  useEffect(() => { setCollapsed(localStorage.getItem(KEY) === '1'); }, []);
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  useEffect(() => { if (user && !canOpen(path, user.role)) router.replace('/dashboard'); }, [user, path, router]);
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [path]);

  const toggle = useCallback(() => {
    setCollapsed((c) => {
      localStorage.setItem(KEY, c ? '0' : '1');
      return !c;
    });
  }, []);
  const closeDrawer = useCallback(() => setDrawer(false), []);

  if (loading || !user) return <FullScreenLoader />;

  // three fixed cards with space on every side: sidebar, header, content. Only the content card scrolls.
  return (
    <div className="flex h-[100dvh] gap-2 p-2 sm:gap-3 sm:p-3 lg:gap-4 lg:p-4">
      <Sidebar collapsed={collapsed} drawerOpen={drawer} onCloseDrawer={closeDrawer} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3 lg:gap-4">
        <Topbar collapsed={collapsed} onToggleCollapse={toggle} onOpenDrawer={() => setDrawer(true)} />
        <main className="glass relative min-h-0 flex-1 overflow-hidden rounded-[1.75rem]">
          <div ref={scroller} id="content-scroll" className="h-full overflow-y-auto overscroll-contain px-3 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6">
            <div key={path} className="page-enter mx-auto max-w-[1360px]">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

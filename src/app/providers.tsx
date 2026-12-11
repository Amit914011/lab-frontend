'use client';

import { AuthProvider } from '@/context/AuthContext';
import { SocketProvider } from '@/context/SocketContext';
import { FlashProvider } from '@/context/FlashContext';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <FlashProvider>
        <SocketProvider>{children}</SocketProvider>
      </FlashProvider>
    </AuthProvider>
  );
}

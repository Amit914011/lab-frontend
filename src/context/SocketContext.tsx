'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { TOKEN_KEY } from '@/api/axiosClient';
import { notificationService } from '@/services/notification.service';
import { useAuth } from './AuthContext';
import type { AppNotification } from '@/types';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

interface Toast extends AppNotification {
  key: string;
}

interface SocketState {
  socket: Socket | null;
  connected: boolean;
  notifications: AppNotification[];
  unread: number;
  markRead: (id: string) => void;
  toggleRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  removeAll: () => void;
  reloadNotifications: () => void;
}

const SocketContext = createContext<SocketState | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const reloadNotifications = useCallback(async () => {
    try {
      const res = await notificationService.list();
      setNotifications(res.data);
      setUnread(res.unread);
    } catch {
      /* the bell just stays as it was */
    }
  }, []);

  const dismiss = useCallback((key: string) => {
    setToasts((t) => t.filter((x) => x.key !== key));
    clearTimeout(timers.current[key]);
  }, []);

  useEffect(() => {
    if (!user) return;
    reloadNotifications();

    const s = io(SOCKET_URL, { auth: { token: localStorage.getItem(TOKEN_KEY) }, transports: ['websocket', 'polling'] });
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', () => setConnected(false));
    // after a network drop, anything could have changed: pull the bell again
    s.io.on('reconnect', () => reloadNotifications());

    s.on('notification:new', (n: AppNotification) => {
      setNotifications((list) => [n, ...list].slice(0, 40));
      setUnread((u) => u + 1);
      const key = `${n._id}-${Date.now()}`;
      setToasts((t) => [...t, { ...n, key }].slice(-4));
      timers.current[key] = setTimeout(() => dismiss(key), n.type === 'critical' ? 10000 : 6000);
    });

    setSocket(s);
    return () => {
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user, reloadNotifications, dismiss]);

  const markRead = useCallback((id: string) => {
    setNotifications((list) => list.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    notificationService.markRead(id).catch(() => {});
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((list) => list.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    notificationService.markAllRead().catch(() => {});
  }, []);

  const toggleRead = useCallback((id: string) => {
    let next = true;
    setNotifications((list) => list.map((n) => {
      if (n._id !== id) return n;
      next = !n.isRead;
      return { ...n, isRead: next };
    }));
    setUnread((u) => Math.max(0, u + (next ? -1 : 1)));
    notificationService.setRead(id, next).catch(() => reloadNotifications());
  }, [reloadNotifications]);

  const remove = useCallback((id: string) => {
    setNotifications((list) => {
      const gone = list.find((n) => n._id === id);
      if (gone && !gone.isRead) setUnread((u) => Math.max(0, u - 1));
      return list.filter((n) => n._id !== id);
    });
    notificationService.remove(id).catch(() => reloadNotifications());
  }, [reloadNotifications]);

  const removeAll = useCallback(() => {
    setNotifications([]);
    setUnread(0);
    notificationService.removeAll().catch(() => reloadNotifications());
  }, [reloadNotifications]);

  const value = useMemo(
    () => ({ socket, connected, notifications, unread, markRead, toggleRead, markAllRead, remove, removeAll, reloadNotifications }),
    [socket, connected, notifications, unread, markRead, toggleRead, markAllRead, remove, removeAll, reloadNotifications]
  );

  const icon = { info: Info, success: CheckCircle2, warning: AlertTriangle, critical: AlertTriangle } as const;
  const tone = {
    info: 'border-sky',
    success: 'border-leaf',
    warning: 'border-amber',
    critical: 'border-blood crit-pulse',
  } as const;
  const iconTone = { info: 'text-sky', success: 'text-leaf', warning: 'text-amber', critical: 'text-blood' } as const;

  return (
    <SocketContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-16 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => {
          const Icon = icon[t.type];
          return (
            <div key={t.key} className={`toast-in glass-pop pointer-events-auto flex gap-3 rounded-2xl border-l-4 p-3 ${tone[t.type]}`}>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconTone[t.type]}`} />
              <button
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  markRead(t._id);
                  dismiss(t.key);
                  if (t.link) router.push(t.link);
                }}
              >
                <p className="text-sm font-semibold">{t.title}</p>
                {t.message && <p className="truncate text-xs text-muted">{t.message}</p>}
              </button>
              <button aria-label="Dismiss" onClick={() => dismiss(t.key)} className="text-muted hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};

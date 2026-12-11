'use client';

import { useEffect, useRef } from 'react';
import { useSocket } from '@/context/SocketContext';

// Re-run `reload` whenever the server pushes one of these events (debounced), so screens stay live without refresh
export function useRealtime(events: string[], reload: () => void) {
  const { socket } = useSocket();
  const fn = useRef(reload);
  fn.current = reload;
  const key = events.join('|');

  useEffect(() => {
    if (!socket) return;
    let timer: ReturnType<typeof setTimeout>;
    const handler = () => {
      clearTimeout(timer);
      timer = setTimeout(() => fn.current(), 250);
    };
    const list = key.split('|');
    list.forEach((e) => socket.on(e, handler));
    // when the connection comes back after a drop, refresh once to catch up
    socket.io.on('reconnect', handler);
    return () => {
      clearTimeout(timer);
      list.forEach((e) => socket.off(e, handler));
      socket.io.off('reconnect', handler);
    };
  }, [socket, key]);
}

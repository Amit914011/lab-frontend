'use client';

import { useEffect, useState } from 'react';

// keeps an element mounted for a moment after `open` turns false, so its exit animation can play
export function usePresence(open: boolean, ms = 150) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { mounted: mounted || open, closing: mounted && !open };
}

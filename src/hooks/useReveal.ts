'use client';

import { useLayoutEffect, type RefObject } from 'react';
import { usePathname } from 'next/navigation';

// Cards, table rows, list items and anything marked data-reveal fade and slide in ONE BY ONE as they enter the visible part of the content card.
// Content that arrives later (data loaded from the API, live updates) is picked up by the MutationObserver, so new rows animate in too.
const SELECTOR = '.card, .tbl tbody tr, [data-reveal], ul > li, dl > div';

export function useReveal(rootRef: RefObject<HTMLElement>) {
  const path = usePathname();

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        visible.forEach((entry, i) => {
          const el = entry.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(i, 12) * 55}ms`;
          el.classList.add('is-in');
          io.unobserve(el);
          setTimeout(() => { el.style.transitionDelay = ''; }, 1100);
        });
      },
      { root, threshold: 0, rootMargin: '0px 0px -32px 0px' }
    );

    const prepare = (el: Element) => {
      if (el.classList.contains('reveal') || el.closest('[data-no-reveal]')) return;
      el.classList.add('reveal');
      io.observe(el);
    };
    const scan = (node: ParentNode) => node.querySelectorAll(SELECTOR).forEach(prepare);

    scan(root);
    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) =>
        m.addedNodes.forEach((n) => {
          if (n.nodeType !== 1) return;
          const el = n as Element;
          if (el.matches(SELECTOR)) prepare(el);
          scan(el);
        })
      );
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [path, rootRef]);
}

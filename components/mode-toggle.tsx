'use client';

import * as React from 'react';
import { Eclipse } from 'lucide-react';
import { useTheme } from 'next-themes';

import { Button } from '@/components/ui/button';

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => unknown;
};

export function ModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  function handleToggle() {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const doc = document as ViewTransitionDocument;

    const applyTheme = () => {
      root.classList.remove('light', 'dark');
      root.classList.add(next);
      root.style.colorScheme = next;
      setTheme(next);
    };

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof doc.startViewTransition === 'function' && !prefersReducedMotion) {
      doc.startViewTransition(applyTheme);
      return;
    }

    root.classList.add('theme-transition');
    void window.getComputedStyle(root).backgroundColor;
    requestAnimationFrame(() => {
      setTheme(next);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        root.classList.remove('theme-transition');
      }, 550);
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleToggle}
      aria-label="Toggle light and dark theme"
      title="Switch light / dark theme"
      className="cursor-pointer border-[#D6D0C4] bg-white text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2E2A25] dark:bg-[#1C1917] dark:text-[#F5F1EA] dark:hover:bg-[#26221E]"
    >
      <Eclipse
        className="h-[1.1rem] w-[1.1rem] transition-transform duration-500 ease-in-out rotate-0 dark:rotate-180"
        aria-hidden="true"
      />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}

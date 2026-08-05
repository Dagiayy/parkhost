"use client";

import { useRef } from 'react';

/**
 * Wraps children in a card whose border glows under the cursor (tracks --x/--y for the
 * `.spotlight-border` CSS in globals.css) and lifts on hover via `.card-3d`. Drop-in
 * replacement for a plain `<div className="rounded-2xl ...">` wrapper anywhere a stat
 * tile, summary card, or panel should feel physically present rather than flat.
 */
export function SpotlightCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--y', `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`spotlight-border card-3d ${className}`}
    >
      {children}
    </div>
  );
}

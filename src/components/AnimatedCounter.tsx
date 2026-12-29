import { useEffect, useState } from 'react';

interface AnimatedCounterProps {
  target: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  formatIndian?: boolean;
}

export function AnimatedCounter({
  target,
  durationMs = 850,
  prefix = '',
  suffix = '',
  formatIndian = false,
}: AnimatedCounterProps) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setValue(target);
      return;
    }

    let frameId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp settling
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  const formatted = formatIndian ? value.toLocaleString('en-IN') : String(value);

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

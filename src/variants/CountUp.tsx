import { useEffect, useRef, useState } from 'react';
import { VARIANT } from './variant';

/** Number that counts up once when it appears (hybrid look only). Plain number otherwise or with reduced motion. */
export default function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(VARIANT === 'c' ? 0 : value);
  const raf = useRef(0);
  useEffect(() => {
    if (VARIANT !== 'c' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Number.isFinite(value)) { setShown(value); return; }
    const t0 = performance.now(), dur = 900;
    const step = (now: number) => {
      const k = Math.min((now - t0) / dur, 1);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);
  return <>{shown}</>;
}

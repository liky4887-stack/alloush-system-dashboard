/*
 * Chart code ported from "Corbel - Sales Analytics Dashboard" by Code and Chill.
 * Source: https://21st.dev/@codeandchill/components/corbel-sales-dashboard (MIT).
 * Adapted to this app's real HR data and palette. See /NOTICE. The paid full
 * Corbel template is separate and not used.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { IN_OUT, Count, InfoDot, num } from './shared';

/* Corbel Donut, ported unchanged in structure and motion. Data swapped for the real
   workforce split. The "vs last month" line is dropped: no historical snapshot exists. */
const GAP = 1.4;

export interface DonutPart { label: string; value: number }

export default function StatusDonut({ title, tip, parts }: { title: string; tip: string; parts: DonutPart[] }) {
  const [focus, setFocus] = useState(-1);
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);
  const total = parts.reduce((a, p) => a + p.value, 0);
  let acc = 0;
  const segs = parts.map((p) => { const s = { start: acc, len: total > 0 ? (p.value / total) * 100 : 0 }; acc += s.len; return s; });
  const big = parts.reduce((b, p, j) => (p.value > (parts[b]?.value ?? 0) ? j : b), 0);
  const k = focus < 0 ? big : focus;
  const p = parts[k];
  return (
    <>
      <header className="mb-3.5 flex min-h-8 items-center"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{title} <InfoDot text={tip} /></h2></header>
      <div className="grid grid-cols-[minmax(0,1fr)_168px] items-center gap-[18px] max-sm:grid-cols-1">
        <div className="min-w-0">
          <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.025em]"><Count value={total} format={num} duration={1.3} delay={first.current ? 0.8 : 0.1} /></p>
          <ul className="m-0 mt-3.5 grid list-none gap-0.5 p-0">
            {parts.map((part, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={focus === i}
                  aria-label={`${part.label}: ${num(part.value)} (${total > 0 ? Math.round((part.value / total) * 100) : 0}%)`}
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  onFocus={() => setFocus(i)}
                  onBlur={() => setFocus(-1)}
                  onClick={() => setFocus((f) => (f === i ? -1 : i))}
                  className={`-ml-2 flex w-full items-center gap-[9px] rounded-[9px] px-2 py-1.5 transition-[background-color,opacity] duration-200 hover:bg-[var(--cbd-well)] ${focus >= 0 && focus !== i ? 'opacity-40' : ''}`}
                >
                  <i className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ background: `var(--cbd-c${i + 1})` }} />
                  <motion.span key={part.label} className="cbd-muted flex-1 text-left text-[12.5px] rtl:text-right" initial={first.current ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 + i * 0.05 }}>{part.label}</motion.span>
                  <b className="text-[12.5px] font-semibold"><Count value={part.value} format={num} duration={1.1} delay={first.current ? 0.8 : 0.1} /></b>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-square w-[168px] max-sm:row-start-1 max-sm:w-40 max-sm:justify-self-center" dir="ltr">
          <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible" role="img" aria-label={title}>
            <circle cx="80" cy="80" r="62" fill="none" stroke="var(--cbd-well)" strokeWidth={20} />
            {segs.map((s, i) => (
              <motion.circle
                key={i}
                cx="80" cy="80" r="62" fill="none" strokeWidth={20}
                stroke={`var(--cbd-c${i + 1})`}
                className="cursor-pointer"
                onPointerEnter={() => setFocus(i)}
                onPointerLeave={() => setFocus(-1)}
                initial={{ pathLength: 0, rotate: -90 }}
                animate={{ pathLength: Math.max(0, s.len - GAP) / 100, rotate: -90 + (s.start + GAP / 2) * 3.6, opacity: focus < 0 || focus === i ? 1 : 0.32, scale: focus === i ? 1.06 : 1 }}
                transition={{ pathLength: { duration: first.current ? 1.1 : 0.9, ease: IN_OUT, delay: first.current ? 0.7 + i * 0.18 : 0.1 }, rotate: { duration: first.current ? 1.1 : 0.9, ease: IN_OUT, delay: first.current ? 0.7 + i * 0.18 : 0.1 }, default: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
                style={{ originX: '50%', originY: '50%' }}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <b className="text-[26px] font-semibold leading-[1.1] tracking-[-0.03em]"><Count value={p && total > 0 ? (p.value / total) * 100 : 0} format={(n) => `${Math.round(n)}%`} duration={0.6} /></b>
            <small className="cbd-faint text-xs">{p?.label}</small>
          </div>
        </div>
      </div>
    </>
  );
}

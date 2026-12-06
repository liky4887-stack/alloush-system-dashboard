/*
 * Chart code ported from "Corbel - Sales Analytics Dashboard" by Code and Chill.
 * Source: https://21st.dev/@codeandchill/components/corbel-sales-dashboard (MIT).
 * Adapted to this app's real HR data and palette. See /NOTICE. The paid full
 * Corbel template is separate and not used.
 */
import { motion } from 'motion/react';
import { Count, fillY } from './shared';

/* Corbel's KPI-tile mini diagrams, ported unchanged in structure and motion.
   Only the two with honest HR equivalents are used: MiniBars (weekly expiries)
   and MiniRing (share of the workforce). Spark needs a time series we do not
   have for those tiles, and the Equaliser would only duplicate the rig grid. */

export function MiniBars({ values, delay = 0.45 }: { values: number[]; delay?: number }) {
  const max = Math.max(...values, 1);
  return (
    <span className="flex h-[42px] items-stretch gap-[5px]" dir="ltr">
      {values.map((v, i) => (
        <span key={i} className="cbd-well relative w-[13px] overflow-hidden rounded-[5px]">
          <motion.span
            className="absolute inset-0 rounded-[5px]"
            style={{ background: i === values.length - 1 ? 'var(--cbd-primary)' : 'var(--cbd-c2)' }}
            initial={{ y: '100%' }}
            animate={{ y: `${fillY(v * 0.92, max)}%` }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: delay + i * 0.08 }}
          />
        </span>
      ))}
    </span>
  );
}

export function MiniRing({ share, delay = 0.45 }: { share: number; delay?: number }) {
  return (
    <span className="relative h-[46px] w-[46px]" dir="ltr">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="rgba(255,255,255,.22)" />
        <motion.circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cbd-c1)" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: share }} transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1], delay }} />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold"><Count value={share * 100} format={(n) => `${Math.round(n)}%`} duration={1.4} delay={delay} /></b>
    </span>
  );
}

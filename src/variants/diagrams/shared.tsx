/* eslint-disable react-refresh/only-export-components -- shared helpers next to components */
/*
 * Chart code ported from "Corbel - Sales Analytics Dashboard" by Code and Chill.
 * Source: https://21st.dev/@codeandchill/components/corbel-sales-dashboard (MIT).
 * Adapted to this app's real HR data and palette. See /NOTICE. The paid full
 * Corbel template is separate and not used.
 */
import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { ArrowUp, Info } from 'lucide-react';

/* Corbel's motion vocabulary, ported unchanged: things arrive fast and settle long. */
export const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const num = (n: number) => Math.round(n).toLocaleString('en-US');
export const fillY = (v: number, max: number) => (1 - Math.min(1, max > 0 ? v / max : 0)) * 100;

/** A figure that counts to its value, through a formatter, from where it is. (Corbel Count, unchanged) */
export function Count({ value, format, duration = 1.2, delay = 0, className }: { value: number; format: (n: number) => string; duration?: number; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration, delay, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [value, duration, delay, reduce, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

/** Corbel Delta chip, unchanged. */
export function Delta({ v }: { v: number }) {
  const down = v < 0;
  return (
    <span className={`cbd-delta ${down ? 'is-down' : ''}`}>
      <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />
      <span className="sr-only">{down ? 'down ' : 'up '}</span>
      {`${Math.abs(v * 100).toFixed(1)}%`}
    </span>
  );
}

/** Corbel InfoDot, unchanged. */
export function InfoDot({ text }: { text: string }) {
  return (
    <span className="cbd-faint inline-grid place-items-center rounded-full" tabIndex={0} role="note" aria-label={text} title={text}>
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

/** Corbel Land: a card landing in reading order: up, a touch of scale, settle. */
export function Land({ i = 0, className = '', children, label }: { i?: number; className?: string; children: ReactNode; label?: string }) {
  return (
    <motion.section
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: EXPO, delay: 0.05 + i * 0.07 }}
    >
      {children}
    </motion.section>
  );
}

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Corbel Segmented (small), unchanged except the label set. Rendered dir="ltr" so the
    pill's x math holds in RTL; labels themselves stay localized. */
export function Segmented<T extends string>({ items, value, onChange, label }: {
  items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string;
}) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length;
    const next = items[n];
    if (!next) return;
    onChange(next.id);
    e.currentTarget.querySelectorAll('button')[n]?.focus();
  };
  return (
    <div role="group" aria-label={label} onKeyDown={onKey} dir="ltr" className="cbd-well relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]">
      <span className="pointer-events-none absolute inset-y-[3px] left-[3px]" style={{ width: `calc((100% - 6px) / ${items.length})` }} aria-hidden="true">
        <motion.span
          className="cbd-seg-pill block h-full rounded-full"
          initial={false}
          animate={{ x: `${i * 100}%` }}
          transition={{ duration: 0.5, ease: EXPO }}
        />
      </span>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(it.id)}
            className={`relative z-[1] inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-[11px] text-xs font-semibold transition-colors ${on ? '' : 'cbd-muted hover:text-[var(--cbd-text)]'}`}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

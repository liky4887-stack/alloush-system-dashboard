/*
 * Chart code ported from "Corbel - Sales Analytics Dashboard" by Code and Chill.
 * Source: https://21st.dev/@codeandchill/components/corbel-sales-dashboard (MIT).
 * Adapted to this app's real HR data and palette. See /NOTICE. The paid full
 * Corbel template is separate and not used.
 */
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLang } from '@/i18n';
import { BACK, EXPO, Count, Delta, InfoDot, Segmented, fillY, num, useSize } from './shared';

/* Corbel RevenueChart, ported unchanged in structure and motion. Data swapped for real HR
   numbers: employees per joining month, this year vs last year. The forecast treatment is
   dropped on purpose: we have no honest forecast, so every bar is recorded data. */

function axisMax(top: number) {
  const t = top * 1.04;
  const step = [1, 2, 3, 5, 10, 15, 20, 25, 50, 75, 100].find((st) => st * 4 >= t) ?? Math.ceil(t / 4);
  return step * 4;
}

export default function JoinersChart({ cur, prev, missing }: { cur: number[]; prev: number[]; missing: number }) {
  const { t, lang } = useLang();
  const now = new Date();
  const YEAR = now.getFullYear();
  const MONTH = now.getMonth(); // current month index; bars after it are simply zero
  const monthsFmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { month: 'short' });
  const MONTHS = Array.from({ length: 12 }, (_, i) => monthsFmt.format(new Date(2026, i, 1)));

  const [year, setYear] = useState<'cur' | 'prev'>('cur');
  const [pinned, setPinned] = useState(MONTH);
  const [shown, setShown] = useState(MONTH);
  const [capKey, setCapKey] = useState(0);
  const [entered, setEntered] = useState(false);
  const [plotRef, plot] = useSize<HTMLDivElement>();
  const colsRef = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  useEffect(() => { const tm = window.setTimeout(() => setEntered(true), reduce ? 0 : 1500); return () => window.clearTimeout(tm); }, [reduce]);

  const data = year === 'cur' ? cur : prev;
  const max = axisMax(Math.max(...cur, ...prev, 1));
  const done = year === 'cur' ? data.filter((_, i) => i <= MONTH) : data;
  const avg = done.length ? done.reduce((a, b) => a + b, 0) / done.length : 0;
  const total = done.reduce((a, b) => a + b, 0);
  const yr = year === 'cur' ? YEAR : YEAR - 1;
  const v = data[shown] ?? 0;
  const yoy = year === 'cur' && shown <= MONTH ? ((cur[shown] ?? 0) - (prev[shown] ?? 0)) / Math.max(1, prev[shown] ?? 0) : null;
  const yoyKnown = year === 'cur' && shown <= MONTH && (prev[shown] ?? 0) > 0;
  const H = plot.h || 238;
  const barTop = (H * fillY(v, max)) / 100;
  const tipY = Math.max(-10, barTop - 96 - 14);
  const nearest = (x: number) => {
    const box = colsRef.current?.getBoundingClientRect();
    if (!box || !box.width) return shown;
    return Math.max(0, Math.min(11, Math.floor(((x - box.left) / box.width) * 12)));
  };
  const onKey = (i: number) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? 11 : -1;
    if (n < 0 || n > 11) return;
    e.preventDefault();
    setPinned(n); setShown(n);
    btns.current[n]?.focus();
  };
  const glide = entered ? { duration: 0.55, ease: EXPO } : { duration: 0.7, ease: EXPO, delay: 1.5 };
  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t('dia.joinersTitle')} <InfoDot text={t('dia.joinersTip', { n: missing })} /></h2>
        <span className="cbd-faint text-[12.5px] max-sm:order-3 max-sm:w-full">{year === 'cur' ? t('dia.soFar', { n: num(total) }) : t('dia.inYear', { n: num(total), y: yr })}</span>
        <div className="ml-auto">
          <Segmented label={t('dia.yearLabel')} items={[{ id: 'prev', label: String(YEAR - 1) }, { id: 'cur', label: String(YEAR) }]} value={year} onChange={(y) => setYear(y as 'cur' | 'prev')} />
        </div>
      </header>
      <div className="relative pb-7" dir="ltr">
        <div ref={plotRef} className="relative h-[238px] max-sm:h-[210px]">
          {/* y axis: five dashed lines, labels count to the new scale */}
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="relative h-0 pl-11 max-sm:pl-[38px]">
                <motion.i className="block origin-left border-t border-dashed border-[var(--cbd-line-2)]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, ease: EXPO, delay: 0.55 + i * 0.06 }} />
                <span className="cbd-faint absolute left-0 -top-2 w-9 text-right text-[11px] max-sm:w-8">
                  <Count value={max * (1 - i / 4)} format={(n) => String(Math.round(n))} duration={0.9} />
                </span>
              </div>
            ))}
          </div>
          {/* the dashed average line */}
          <motion.div
            className="pointer-events-none absolute left-11 right-0 top-0 z-[2] h-0 border-t-[1.5px] border-dashed border-[var(--cbd-c3)] max-sm:left-[38px]"
            initial={{ opacity: 0, y: H }}
            animate={{ opacity: 1, y: H * (1 - avg / max) }}
            transition={{ duration: 1, ease: EXPO, delay: entered ? 0.15 : 1.3 }}
            aria-hidden="true"
          >
            <span className="cbd-avg absolute -top-[21px] right-0 rounded-md px-[7px] py-px text-[11px] font-semibold">{t('dia.avg', { n: num(avg) })}</span>
          </motion.div>
          <div
            ref={colsRef}
            role="group"
            aria-label={`${t('dia.joinersTitle')} ${yr}`}
            className="absolute inset-y-0 left-11 right-0 grid grid-cols-12 max-sm:left-[38px]"
            onPointerMove={(e) => { if (e.pointerType === 'mouse') { const i = nearest(e.clientX); if (i !== shown) setShown(i); } }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setShown(pinned); }}
            onClick={(e) => { const i = nearest(e.clientX); setPinned(i); setShown(i); setCapKey((k) => k + 1); }}
          >
            {/* the lens: one highlighted bar that glides between months */}
            <motion.div
              className="pointer-events-none absolute inset-y-0 left-0 z-[1] flex justify-center"
              style={{ width: 'calc(100% / 12)' }}
              initial={{ x: '0%', opacity: 0 }}
              animate={{ x: `${shown * 100}%`, opacity: 1 }}
              transition={{ x: glide, opacity: { duration: 0.3, delay: entered ? 0 : 1.4 } }}
              aria-hidden="true"
            >
              <span className="relative h-full w-[min(30px,66%)] overflow-hidden rounded-full">
                <motion.span
                  className="cbd-lens absolute inset-0 rounded-full"
                  initial={{ y: '100%' }}
                  animate={{ y: `${fillY(v, max)}%` }}
                  transition={entered ? { duration: 0.6, ease: EXPO } : { duration: 0.8, ease: EXPO, delay: 1.5 }}
                >
                  <motion.span key={capKey} className="absolute left-1/2 top-[7px] -ml-[5px] h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,.3)]" initial={{ scale: capKey ? 1.8 : 1 }} animate={{ scale: 1 }} transition={{ duration: 0.6, ease: BACK }} />
                </motion.span>
              </span>
            </motion.div>
            {MONTHS.map((m, i) => (
              <button
                key={m}
                ref={(el) => { btns.current[i] = el; }}
                type="button"
                tabIndex={i === pinned ? 0 : -1}
                aria-label={`${m} ${yr}: ${num(data[i] ?? 0)}`}
                onFocus={() => setShown(i)}
                onBlur={() => setShown(pinned)}
                onKeyDown={onKey(i)}
                className="group relative flex h-full justify-center rounded-[10px] focus-visible:outline-offset-[-2px]"
              >
                <span className="relative h-full w-[min(30px,66%)] overflow-hidden rounded-full">
                  <motion.span
                    className="cbd-hatch absolute inset-0 rounded-full"
                    initial={{ y: '100%' }}
                    animate={{ y: `${fillY(data[i] ?? 0, max)}%` }}
                    transition={{ duration: entered ? 0.77 : 1.1, ease: EXPO, delay: (entered ? 0.05 : 0.55) + i * (entered ? 0.03 : 0.045) }}
                  />
                </span>
                <motion.span
                  className={`absolute -bottom-[25px] text-[11px] transition-colors ${i === shown ? 'font-semibold' : 'cbd-faint'}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 + i * 0.03 }}
                >
                  {m}
                </motion.span>
              </button>
            ))}
            {/* the tooltip rides with the lens */}
            <motion.div
              className="pointer-events-none absolute left-0 top-0 z-[3]"
              style={{ width: 'calc(100% / 12)' }}
              initial={{ x: '0%', y: tipY, opacity: 0, scale: 0.9 }}
              animate={{ x: `${shown * 100}%`, y: tipY, opacity: 1, scale: 1 }}
              transition={{ x: glide, y: glide, opacity: { duration: 0.4, delay: entered ? 0 : 1.95 }, scale: { duration: 0.5, ease: BACK, delay: entered ? 0 : 1.95 } }}
              aria-hidden="true"
            >
              <motion.div
                className="cbd-tip absolute left-1/2 top-0 min-w-[164px] rounded-xl px-3 py-2.5 text-xs"
                initial={false}
                animate={{ x: `-${10 + (shown / 11) * 80}%` }}
                transition={glide}
              >
                <p className="mb-[7px] flex items-center justify-between gap-2 font-semibold"><span>{MONTHS[shown]} {yr}</span></p>
                <dl className="m-0 grid gap-1">
                  <div className="flex justify-between gap-[18px]"><dt className="opacity-70">{t('dia.joiners')}</dt><dd className="m-0 font-semibold"><Count value={v} format={num} duration={0.6} /></dd></div>
                  <div className="flex justify-between gap-[18px]">
                    <dt className="opacity-70">{t('dia.vsLastYear')}</dt>
                    <dd className="m-0 font-semibold">{yoyKnown && yoy !== null ? <Delta v={yoy} /> : '—'}</dd>
                  </div>
                </dl>
              </motion.div>
            </motion.div>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{MONTHS[shown]} {yr}: {num(v)}</p>
      </div>
    </>
  );
}

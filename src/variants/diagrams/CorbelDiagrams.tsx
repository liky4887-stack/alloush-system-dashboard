/*
 * Chart code ported from "Corbel - Sales Analytics Dashboard" by Code and Chill.
 * Source: https://21st.dev/@codeandchill/components/corbel-sales-dashboard (MIT).
 * Adapted to this app's real HR data and palette. See /NOTICE. The paid full
 * Corbel template is separate and not used.
 */
import { useMemo } from 'react';
import { MotionConfig } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type { Employee, Tab } from '@/types';
import { useLang } from '@/i18n';
import { InfoDot, Land } from './shared';
import Gauge from './Gauge';
import JoinersChart from './JoinersChart';
import StatusDonut from './StatusDonut';

/* The Corbel dashboard diagrams (Gauge, monthly bars, Donut) fed with real HR data,
   laid out on Corbel's 12-column grid. The heatmap slot keeps our own docs-expiry
   chart: Corbel's visits-by-time heatmap has no honest HR equivalent. */

const LAHEEB = ['ساحة اللهيب', 'الهيب', 'laheeb', 'LAHEEB', 'لهيب'];
function rigOf(e: Employee) {
  const r0 = (e.rig || '').trim();
  if (!r0) return 'UNASSIGNED';
  if (LAHEEB.includes(r0)) return 'LAHEEB';
  return r0;
}

export default function CorbelDiagrams({ employees, onNavigate }: { employees: Employee[]; onNavigate: (tab: Tab) => void }) {
  const { t, lang } = useLang();

  /* joiners per month, this calendar year and the one before, from joining_date */
  const join = useMemo(() => {
    const yr = new Date().getFullYear();
    const cur = Array(12).fill(0) as number[];
    const prev = Array(12).fill(0) as number[];
    let missing = 0;
    employees.forEach((e) => {
      if (!e.joining_date) { missing++; return; }
      const d = new Date(e.joining_date);
      if (isNaN(d.getTime())) { missing++; return; }
      if (d.getFullYear() === yr) cur[d.getMonth()]++;
      else if (d.getFullYear() === yr - 1) prev[d.getMonth()]++;
    });
    return { cur, prev, missing };
  }, [employees]);

  /* record completeness: rig + position + nationality + both expiry dates recorded */
  const completeness = useMemo(() => {
    const done = employees.filter((e) =>
      (e.rig || '').trim() && (e.position || '').trim() && (e.nationality || '').trim() &&
      (e.auth_expiry_date || '').trim() && (e.health_cert_expiry_date || '').trim()
    ).length;
    return { done, total: employees.length, score: employees.length ? Math.round((done / employees.length) * 100) : 0 };
  }, [employees]);

  /* workforce split: mutually exclusive parts */
  const split = useMemo(() => {
    let suspended = 0, unassigned = 0, onRig = 0;
    employees.forEach((e) => {
      if (e.is_suspended) suspended++;
      else if (rigOf(e) === 'UNASSIGNED') unassigned++;
      else onRig++;
    });
    return [
      { label: t('dia.onRigs'), value: onRig },
      { label: t('common.unassigned'), value: unassigned },
      { label: t('common.suspended'), value: suspended },
    ];
  }, [employees, t]);

  /* our own docs-expiry chart (was OverviewCharts), unchanged */
  const months = useMemo(() => {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { month: 'short' });
    const list = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      return { key: d.getFullYear() * 12 + d.getMonth(), label: fmt.format(d), auth: 0, health: 0 };
    });
    const bump = (iso: string | undefined, f: 'auth' | 'health') => {
      if (!iso) return;
      const d = new Date(iso);
      if (isNaN(d.getTime())) return;
      const m = list.find((x) => x.key === d.getFullYear() * 12 + d.getMonth());
      if (m) m[f]++;
    };
    employees.forEach((e) => { bump(e.auth_expiry_date, 'auth'); bump(e.health_cert_expiry_date, 'health'); });
    return list;
  }, [employees, lang]);
  const maxMonth = Math.max(1, ...months.map((m) => m.auth + m.health));
  const anyDocs = months.some((m) => m.auth + m.health > 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="cbd">
        <div className="cbd-grid">
          <Land i={0} className="cbd-card cbd-span4" label={t('dia.gaugeTitle')}>
            <header className="mb-3.5 flex min-h-8 items-center">
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t('dia.gaugeTitle')} <InfoDot text={t('dia.gaugeTip')} /></h2>
            </header>
            <Gauge score={completeness.score} unit={t('dia.of100')} />
            <div className="mt-4 grid gap-1" aria-live="polite">
              <h3 className="text-sm font-semibold">{t('dia.gaugeNote', { n: completeness.done, m: completeness.total })}</h3>
              <p className="cbd-muted text-[12.5px]">{t('dia.gaugeSub')}</p>
            </div>
            <button type="button" onClick={() => onNavigate('employees')} className="mt-3.5 inline-flex items-center gap-1.5 self-start text-[12.5px] font-semibold underline decoration-[var(--cbd-line-2)] underline-offset-[3px] hover:decoration-current">
              {t('dia.seeEmployees')} <ArrowRight size={14} aria-hidden="true" className="rtl:rotate-180" />
            </button>
          </Land>

          <Land i={1} className="cbd-card cbd-span8" label={t('dia.joinersTitle')}>
            <JoinersChart cur={join.cur} prev={join.prev} missing={join.missing} />
          </Land>

          <Land i={2} className="cbd-card cbd-span5" label={t('dia.splitTitle')}>
            <StatusDonut title={t('dia.splitTitle')} tip={t('dia.splitTip')} parts={split} />
          </Land>

          <Land i={3} className="cbd-card cbd-span7" label={t('ui.chartDocs')}>
            <header className="mb-3.5 flex min-h-8 items-center"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t('ui.chartDocs')}</h2></header>
            {!anyDocs ? <div className="c-chart-empty">{t('ui.chartNoDocs')}</div> : (
              <>
                <div className="c-vbars" dir="ltr">
                  {months.map((m, i) => (
                    <div key={m.key} className="c-vbar">
                      <b>{m.auth + m.health || ''}</b>
                      <span className="c-vbar-stack" style={{ height: `${((m.auth + m.health) / maxMonth) * 100}%`, animationDelay: `${i * 70}ms` }}>
                        <i className="c-seg-health" style={{ flexGrow: m.health }} />
                        <i className="c-seg-auth" style={{ flexGrow: m.auth }} />
                      </span>
                      <em>{m.label}</em>
                    </div>
                  ))}
                </div>
                <div className="c-legend"><span><i className="c-seg-auth" />{t('ui.legendAuth')}</span><span><i className="c-seg-health" />{t('ui.legendHealth')}</span></div>
              </>
            )}
          </Land>
        </div>
      </div>
    </MotionConfig>
  );
}

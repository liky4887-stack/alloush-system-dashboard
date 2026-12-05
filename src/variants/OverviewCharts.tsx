import { useMemo } from 'react';
import type { Employee } from '@/types';
import { useLang, rigLabel } from '@/i18n';

const LAHEEB = ['ساحة اللهيب', 'الهيب', 'laheeb', 'LAHEEB', 'لهيب'];
function rigOf(e: Employee) {
  const r0 = (e.rig || '').trim();
  if (!r0) return 'UNASSIGNED';
  if (LAHEEB.includes(r0)) return 'LAHEEB';
  return r0;
}

/** Two charts built only from the employees already loaded in the app. */
export default function OverviewCharts({ employees }: { employees: Employee[] }) {
  const { t, lang } = useLang();

  const rigs = useMemo(() => {
    const m = new Map<string, number>();
    employees.forEach((e) => { const r = rigOf(e); m.set(r, (m.get(r) || 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [employees]);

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

  const maxRig = Math.max(1, ...rigs.map((r) => r[1]));
  const maxMonth = Math.max(1, ...months.map((m) => m.auth + m.health));
  const anyDocs = months.some((m) => m.auth + m.health > 0);

  return (
    <div className="c-charts">
      <section className="c-chart" aria-label={t('ui.chartRigs')}>
        <h3>{t('ui.chartRigs')}</h3>
        <ul className="c-hbars">
          {rigs.map(([rig, n], i) => (
            <li key={rig}>
              <span className="c-hbar-label">{rigLabel(rig, t)}</span>
              <span className="c-hbar-track"><i style={{ width: `${(n / maxRig) * 100}%`, animationDelay: `${i * 60}ms` }} /></span>
              <b>{n}</b>
            </li>
          ))}
        </ul>
      </section>
      <section className="c-chart" aria-label={t('ui.chartDocs')}>
        <h3>{t('ui.chartDocs')}</h3>
        {!anyDocs ? <div className="c-chart-empty">{t('ui.chartNoDocs')}</div> : (
          <>
            <div className="c-vbars">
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
      </section>
    </div>
  );
}

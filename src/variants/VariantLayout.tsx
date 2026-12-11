import brandLight from '@/assets/brand-logo-light.png';
import TabBar from '@/components/TabBar';
import { glassStyles } from '@/components/ui/adjustable-glass-dashboard';
import { ReactNode, useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, Palmtree, UserPlus, ShieldAlert, ShieldX,
  PlaneTakeoff, ClipboardList, LogOut, Search,
} from 'lucide-react';
import type { Tab, Employee } from '@/types';
import { useLang, StringKey } from '@/i18n';
import LanguageToggle from '@/components/LanguageToggle';
import type { Variant } from './variant';
import LuminaBackdrop from './LuminaBackdrop';
import CommandPalette from './CommandPalette';
import { ToastHost } from './toast';

interface Props {
  variant: Variant;
  isHr: boolean;
  active: Tab;
  onChange: (t: Tab) => void;
  roleLabel: string;
  email: string;
  onSignOut: () => void;
  title: string;
  greeting: string;
  footer: string;
  employees?: Employee[];
  onPickEmployee?: (e: Employee) => void;
  children: ReactNode;
}

type Item = { id: Tab; key: StringKey; icon: ReactNode; hrOnly?: boolean };
type Group = { key: StringKey; items: Item[] };

const ICON = 18;
const GROUPS: Group[] = [
  {
    key: 'nav.main',
    items: [
      { id: 'overview', key: 'tab.overview', icon: <LayoutDashboard size={ICON} />, hrOnly: true },
      { id: 'crew-change', key: 'tab.crewChange', icon: <PlaneTakeoff size={ICON} /> },
      { id: 'timesheet', key: 'tab.timesheet', icon: <ClipboardList size={ICON} /> },
    ],
  },
  {
    key: 'nav.people',
    items: [
      { id: 'employees', key: 'tab.employees', icon: <Users size={ICON} /> },
      { id: 'vacations', key: 'tab.vacations', icon: <Palmtree size={ICON} /> },
      { id: 'ended-vacations', key: 'tab.endedVacations', icon: <Palmtree size={ICON} />, hrOnly: true },
      { id: 'emp-requests', key: 'tab.requests', icon: <UserPlus size={ICON} /> },
    ],
  },
  {
    key: 'nav.compliance',
    items: [
      { id: 'expiring-docs', key: 'tab.expiringDocs', icon: <ShieldAlert size={ICON} />, hrOnly: true },
      { id: 'ended-docs', key: 'tab.endedDocs', icon: <ShieldX size={ICON} />, hrOnly: true },
    ],
  },
];

function initials(email: string) {
  return (email.split('@')[0] || 'H').slice(0, 2).toUpperCase();
}

function Mesh() {
  return (
    <div className="v-mesh" aria-hidden="true">
      <i /><i /><i />
    </div>
  );
}

/* Variant A: Corbel floating dock. Icons only, labels as tooltips. */
function Dock({ groups, active, onChange }: { groups: Group[]; active: Tab; onChange: (t: Tab) => void }) {
  const { t } = useLang();
  return (
    <aside className="v-dock hidden md:flex" aria-label="Main">
      <div className="v-dock-mark" dir="ltr">H&amp;E</div>
      {groups.map((g, gi) => (
        <div key={g.key} className="flex flex-col items-center gap-1">
          {gi > 0 && <span className="v-dock-sep" aria-hidden="true" />}
          {g.items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => onChange(it.id)}
              aria-label={t(it.key)}
              aria-current={active === it.id ? 'page' : undefined}
              className="v-dock-btn"
            >
              {it.icon}
              <span className="v-dock-tip">{t(it.key)}</span>
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}

/* Variants B and C: grouped sidebar (shell reference). */
function Sidebar({
  groups, active, onChange, roleLabel, email, onSignOut,
}: {
  groups: Group[]; active: Tab; onChange: (t: Tab) => void; roleLabel: string; email: string; onSignOut: () => void;
}) {
  const { t } = useLang();
  return (
    <aside className="v-sidebar hidden md:flex" aria-label="Main">
      <div className="v-side-head">
        <span className="v-side-mark" dir="ltr">H&amp;E</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-bold leading-tight" dir="ltr">H&amp;E Associate</span>
          <span className="block truncate text-[11.5px] leading-tight v-muted">{roleLabel}</span>
        </span>
      </div>
      <nav className="v-side-nav hide-scrollbar">
        {groups.map((g) => (
          <div key={g.key} className="v-side-group">
            <h2 className="v-side-label">{t(g.key)}</h2>
            <ul className="flex flex-col gap-0.5">
              {g.items.map((it) => (
                <li key={it.id}>
                  <button
                    type="button"
                    onClick={() => onChange(it.id)}
                    aria-current={active === it.id ? 'page' : undefined}
                    className="v-side-item"
                  >
                    {it.icon}
                    <span className="truncate">{t(it.key)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="v-side-user">
        <span className="v-avatar" dir="ltr">{initials(email)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold leading-tight" dir="ltr">{email}</span>
          <span className="block truncate text-[11px] leading-tight v-muted">{roleLabel}</span>
        </span>
        <button type="button" onClick={onSignOut} className="v-icon-btn" aria-label={t('app.signOut')} title={t('app.signOut')}>
          <LogOut size={16} className="rtl:rotate-180" />
        </button>
      </div>
    </aside>
  );
}

function MobileTabs({ groups, active, onChange }: { groups: Group[]; active: Tab; onChange: (t: Tab) => void }) {
  const { t } = useLang();
  return (
    <div className="flex md:hidden w-full overflow-x-auto py-2 gap-1 hide-scrollbar">
      {groups.flatMap((g) => g.items).map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          aria-current={active === it.id ? 'page' : undefined}
          className="v-chip shrink-0"
        >
          {it.icon}
          <span>{t(it.key)}</span>
        </button>
      ))}
    </div>
  );
}

export default function VariantLayout({
  variant, isHr, active, onChange, roleLabel, email, onSignOut, title, greeting, footer, employees = [], onPickEmployee, children,
}: Props) {
  const { t } = useLang();
  const [palOpen, setPalOpen] = useState(false);
  useEffect(() => {
    if (variant !== 'c') return;
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalOpen((o) => !o); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [variant]);
  const groups = GROUPS
    .map((g) => ({ ...g, items: g.items.filter((i) => isHr || !i.hrOnly) }))
    .filter((g) => g.items.length > 0);

  const heading = (
    <div className="v-heading">
      <p className="v-greeting">{greeting}</p>
      <h1>{title}</h1>
    </div>
  );
  const foot = (
    <footer className="v-footer"><i />{footer}</footer>
  );

  /* ------------------------------ A: dock ------------------------------ */
  if (variant === 'a') {
    return (
      <div className="v-root" data-v="a">
        <Mesh />
        <Dock groups={groups} active={active} onChange={onChange} />
        <div className="v-page md:ps-24">
          <header className="v-pane v-topbar">
            <div className="flex items-center gap-3 min-w-0">
              <span className="v-side-mark md:hidden" dir="ltr">H&amp;E</span>
              <span className="min-w-0">
                <strong className="block text-sm font-bold leading-tight" dir="ltr">H&amp;E Associate</strong>
                <span className="block text-xs leading-tight v-muted">{roleLabel}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <LanguageToggle />
              <span className="text-xs v-muted hidden sm:inline-block" dir="ltr">{email}</span>
              <button type="button" onClick={onSignOut} className="v-btn-ink">
                <LogOut size={14} className="rtl:rotate-180" /> {t('app.signOut')}
              </button>
            </div>
          </header>
          <MobileTabs groups={groups} active={active} onChange={onChange} />
          <main className="v-pane v-main">
            {heading}
            <div className="mt-6">{children}</div>
            {foot}
          </main>
        </div>
      </div>
    );
  }

  /* ----------------------- B and C: sidebar shell ---------------------- */
  const glass = variant === 'c';
  return (
    <div className="v-root v-shell" data-v={variant}>
            {glass && <LuminaBackdrop tone="dark" ownPhoto />}
      {glass && <img src={brandLight} className="c-watermark" alt="" aria-hidden="true" />}
      {glass && <img src={brandLight} className="c-brandmark" alt="" aria-hidden="true" />}
      {!glass && <Sidebar groups={groups} active={active} onChange={onChange} roleLabel={roleLabel} email={email} onSignOut={onSignOut} />}
      <div className="v-col">
        <header className="v-header">
          <div className="flex items-center gap-2 min-w-0 text-[13px]">
            {glass && <img src={brandLight} alt="" className="v-hdr-logo" />}
            <span className="v-muted truncate" dir="ltr">H&amp;E Associate</span>
            <span className="v-muted rtl:rotate-180">/</span>
            <span className="font-semibold truncate">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            {glass && (
              <button type="button" className="c-search-btn" onClick={() => setPalOpen(true)} aria-label={t('ui.search')}>
                <Search size={15} /><span>{t('ui.search')}</span><kbd className="c-kbd" dir="ltr">Ctrl K</kbd>
              </button>
            )}
            <LanguageToggle />
            <button type="button" onClick={onSignOut} className="v-btn-ink md:hidden">
              <LogOut size={14} className="rtl:rotate-180" /> {t('app.signOut')}
            </button>
          </div>
        </header>
        <div className="v-content">
          {!glass && <MobileTabs groups={groups} active={active} onChange={onChange} />}
          {heading}
          {glass && <div className="v-bubble gw-root"><style>{glassStyles}</style><TabBar active={active} onChange={onChange} isHr={isHr} /></div>}
          <div className={glass ? 'v-pane v-body' : 'v-body-flat'}>{glass ? <div key={active} className="c-page-in">{children}</div> : children}</div>
          {foot}
        </div>
      </div>
      {glass && (
        <>
          <CommandPalette open={palOpen} onClose={() => setPalOpen(false)} pages={groups.flatMap((g) => g.items)} employees={employees} onGo={onChange} onPickEmployee={(e) => onPickEmployee?.(e)} />
          <ToastHost />
        </>
      )}
    </div>
  );
}

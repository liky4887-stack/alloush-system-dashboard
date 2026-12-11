import brandOrb from '@/assets/brand-logo.png';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Session } from '@supabase/supabase-js';
import TabBar from '@/components/TabBar';
import SignIn1 from '@/components/ui/modern-stunning-sign-in';
import { glassStyles } from '@/components/ui/adjustable-glass-dashboard';
import { LogOut } from 'lucide-react';
import { Tab, Employee } from '@/types';
import LanguageToggle from '@/components/LanguageToggle';
import VariantLayout from '@/variants/VariantLayout';
import LuminaBackdrop from '@/variants/LuminaBackdrop';
import { VARIANT } from '@/variants/variant';
import { toast } from '@/variants/toast';
import { normalizeRig } from '@/lib/rigs';
import { watchTables } from '@/lib/realtimeHub';
import { createSingleFlight, withBackoff } from '@/lib/loadGuard';
import { EMPLOYEE_COLUMNS } from '@/lib/columns';
import { useLang, StringKey } from '@/i18n';
import { COMPACT_RENDERING, useMediaMatch } from '@/variants/useMediaMatch';

const TAB_TITLE_KEYS: Record<Tab, StringKey> = {
  'overview': 'tab.overview',
  'crew-change': 'tab.crewChange',
  'employees': 'tab.employees',
  'vacations': 'tab.vacations',
  'timesheet': 'tab.timesheet',
  'ended-vacations': 'tab.endedVacations',
  'emp-requests': 'tab.requests',
  'expiring-docs': 'tab.expiringDocs',
  'ended-docs': 'tab.endedDocs',
};

const GlassReveal21st = lazy(() => import('@/components/ui/liquid-glass-logo-reveal'));

// Each tab is its own chunk, loaded when first opened (smaller first download).
const OverviewTab = lazy(() => import('@/components/overview/OverviewTab'));
const EmployeesTab = lazy(() => import('@/components/employees/EmployeesTab'));
const VacationsTab = lazy(() => import('@/components/vacations/VacationsTab'));
const EndedVacationsTab = lazy(() => import('@/components/vacations/EndedVacationsTab'));
const EmployeeRequestsTab = lazy(() => import('@/components/emp-requests/EmployeeRequestsTab'));
const ExpiringDocsTab = lazy(() => import('@/components/documents/ExpiringDocsTab'));
const EndedDocsTab = lazy(() => import('@/components/documents/EndedDocsTab'));
const CrewChangeTab = lazy(() => import('@/components/crew/CrewChangeTab'));
const TimesheetTab = lazy(() => import('@/components/crew/TimesheetTab'));

// Last good employee list per role+rig, kept on this device so reopening the
// app shows data instantly; the fresh fetch always replaces it.
const cacheKey = (role: string, rig: string | null) => `he-emp-cache:${role}:${rig ?? ''}`;
const readCache = (role: string, rig: string | null): Employee[] | null => {
  try {
    const raw = localStorage.getItem(cacheKey(role, rig));
    if (!raw) return null;
    const rows = JSON.parse(raw)?.rows;
    return Array.isArray(rows) && rows.length > 0 ? rows : null;
  } catch { return null; }
};
const writeCache = (role: string, rig: string | null, rows: Employee[]) => {
  try { localStorage.setItem(cacheKey(role, rig), JSON.stringify({ at: Date.now(), rows })); } catch { /* quota or privacy mode: skip */ }
};

const employeeLoad = createSingleFlight<void>();

export default function App() {
  const { t } = useLang();
  const compactOrReduced = useMediaMatch(`${COMPACT_RENDERING}, (prefers-reduced-motion: reduce)`);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<{ role: string; rig: string | null } | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [degraded, setDegraded] = useState(false);
  const [targetRig, setTargetRig] = useState<string | null>(null);

  const loadEmployees = useCallback(async (role: string, rig: string | null) => {
    // NOTE: do not setLoading(true) here. Refetches (realtime, after-save)
    // must not unmount the UI; only the initial load shows the loader.
    try {
      // Retries with exponential backoff + jitter. A failed refresh keeps the last
      // good list on screen (instead of replacing it with a partial one).
      const allEmployees = await withBackoff(async () => {
        const rows: Employee[] = [];
        let from = 0;
        const limit = 1000;
        for (;;) {
          let empQuery = supabase.from('employees').select(EMPLOYEE_COLUMNS).order('employee_number', { ascending: true }).range(from, from + limit - 1);
          if (role === 'SUPERVISOR' && rig) empQuery = empQuery.eq('rig', rig);
          const { data, error } = await empQuery;
          if (error) throw error;
          if (!data || data.length === 0) break;
          rows.push(...(data as unknown as Employee[]));
          if (data.length < limit) break;
          from += limit;
        }
        return rows;
      }, { retries: 3 });
      setEmployees(allEmployees);
      writeCache(role, rig, allEmployees);
      setDegraded(false);
    } catch (e) {
      console.error(e);
      setDegraded(true);
    }
    setLoading(false);
  }, []);

  // Concurrent refreshes (realtime burst + after-save) share one request.
  const fetchData = useCallback((role: string, rig: string | null) => employeeLoad(`${role}:${rig ?? ''}`, () => loadEmployees(role, rig)), [loadEmployees]);

  const fetchProfile = useCallback(async (userId: string) => {
    setLoading(true);
    const { data } = await supabase.from('user_profiles').select('*').eq('id', userId).single();
    if (data) {
      setProfile(data);
      const cached = readCache(data.role, data.rig);
      if (cached) { setEmployees(cached); setLoading(false); }
      if (data.role === 'SUPERVISOR') setActiveTab('vacations');
      fetchData(data.role, data.rig);
    } else {
      await supabase.auth.signOut(); setProfile(null); setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else { setProfile(null); setLoading(false); }
    });
    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  useEffect(() => {
    if (!isSupabaseConfigured || !profile) return;
    // Vacation views watch their own table. The employee snapshot only changes
    // when its own table emits an event (including any side-effect update).
    return watchTables(['employees'], () => { fetchData(profile.role, profile.rig); }, { waitMs: 1000 });
  }, [profile, fetchData]);



  const handleSignOut = async () => {
    try { Object.keys(localStorage).filter(k => k.startsWith('he-emp-cache:')).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
    await supabase.auth.signOut();
  };
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab !== 'employees') setTargetRig(null);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-2xl font-bold text-destructive mb-4">{t('app.configErrorTitle')}</h1>
        <p className="text-foreground">{t('app.configErrorBody')}</p>
      </div>
    );
  }

  if (!session) return <SignIn1 />;
  if (loading || !profile) {
    const staticLoading = (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4" role="status">
        <img src={brandOrb} alt="" width="64" height="64" className="rounded-full" />
        <span className="text-sm text-foreground opacity-80">{t('app.loading')}</span>
      </div>
    );
    if (compactOrReduced) return staticLoading;
    // Preserve the desktop splash and its background when motion is allowed.
    const splashBg = (typeof document !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue('--v-bg').trim()) || '#0e1a26';
    return <Suspense fallback={staticLoading}><div className="min-h-screen bg-background flex justify-center items-center"><GlassReveal21st className="h-[80vh] w-full max-w-lg" background={splashBg} logoColor="#f4f0ea" look="dark" /></div></Suspense>;
  }

  const isHr = profile.role === 'HR';
  // Called by tabs right after a successful save/approve; shows a quiet confirmation in the hybrid look.
  const refreshAfterAction = () => { fetchData(profile.role, profile.rig); if (VARIANT === 'c') toast(t('ui.saved')); };
  const pickEmployee = (e: Employee) => {
    setTargetRig(normalizeRig(e.rig));
    setActiveTab('employees');
  };

  const viewsEl = (
    <Suspense fallback={<div className="py-12 text-center text-sm opacity-70" role="status">…</div>}>
              {degraded && (<div role="status" className="mb-4 rounded-lg border border-[#d4b896]/40 bg-[#d4b896]/10 px-4 py-2 text-sm text-[#f4f0ea]">{t('app.degraded')}</div>)}
              {activeTab === 'overview' && isHr && (<OverviewTab employees={employees} onRigClick={(rig) => { setTargetRig(rig); setActiveTab('employees'); }} onNavigate={handleTabChange} isHr={isHr} onRefresh={refreshAfterAction} />)}
              {activeTab === 'crew-change' && (<CrewChangeTab isHr={isHr} userRig={profile.rig} employees={employees} onRefresh={refreshAfterAction} />)}
              {activeTab === 'employees' && (<EmployeesTab employees={employees} onRefresh={refreshAfterAction} isHr={isHr} userRig={profile.rig} initialRig={targetRig} />)}
              {activeTab === 'vacations' && (<VacationsTab isHr={isHr} userRig={profile.rig} />)}
              {activeTab === 'timesheet' && (<TimesheetTab isHr={isHr} userRig={profile.rig} />)}
              {activeTab === 'ended-vacations' && isHr && (<EndedVacationsTab />)}
              {activeTab === 'emp-requests' && (<EmployeeRequestsTab isHr={isHr} userRig={profile.rig} onRefreshEmployees={refreshAfterAction} />)}
              {activeTab === 'expiring-docs' && isHr && (<ExpiringDocsTab employees={employees} onRefresh={refreshAfterAction} />)}
              {activeTab === 'ended-docs' && isHr && (<EndedDocsTab employees={employees} onRefresh={refreshAfterAction} />)}
    </Suspense>
  );

  if (VARIANT && VARIANT !== 'o') {
    return (
      <VariantLayout
        variant={VARIANT}
        isHr={isHr}
        active={activeTab}
        onChange={handleTabChange}
        roleLabel={isHr ? t('app.hrManagement') : t('app.rigSupervisor', { rig: profile.rig ?? '' })}
        email={session.user.email ?? ''}
        onSignOut={handleSignOut}
        title={t(TAB_TITLE_KEYS[activeTab])}
        greeting={t('app.welcomeBack', { name: isHr ? t('app.hrAdmin') : t('app.rigSupervisor', { rig: profile.rig ?? '' }) })}
        footer={t('app.liveFooter')}
        employees={employees}
        onPickEmployee={pickEmployee}
      >
        {viewsEl}
      </VariantLayout>
    );
  }

  return (
    <div className="gw-root" data-theme="dark" style={{ '--gw-background': '#2a241f', '--gw-surface': '#3a332d', '--gw-panel': '#3a332d', '--gw-ink': '#f4f0ea', '--gw-muted': '#a8a19b', '--gw-accent': '#d4b896', '--gw-border': '#524a43', '--gw-blur': '12px', '--gw-opacity': '0.35', '--gw-saturation': '1.2', '--gw-edge': '0.4', '--gw-tint': '#4a4038' } as React.CSSProperties}>
      <style>{glassStyles}</style>
      {VARIANT === 'o' && <LuminaBackdrop tone="dark" />}
      <img className="gw-room" src="https://cdn.21st.dev/assets/mirror/4a/4a0ed73b8ab76bd427aa70ab124329127f3df27cc7f31223a832ed7d28b3dda4.jpg" alt="" />
      <div className="gw-room-shade" aria-hidden="true" />
      <div className="gw-workspace">
        <header className="gw-topbar gw-glass flex justify-between items-center px-4 sm:px-6">
          <div className="flex items-center gap-3" dir="ltr">
            <div className="flex flex-col">
              <strong className="text-[#f4f0ea] text-sm font-semibold leading-tight">H&E Associate</strong>
              <span className="text-[#a8a19b] text-xs leading-tight">{isHr ? t('app.hrManagement') : t('app.rigSupervisor', { rig: profile.rig ?? '' })}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <LanguageToggle />
            <span className="text-xs text-[#a8a19b] hidden sm:inline-block" dir="ltr">{session.user.email}</span>
            <button onClick={handleSignOut} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-[#f4f0ea] hover:bg-white/10 transition-colors border border-[#524a43]"><LogOut size={14} /> {t('app.signOut')}</button>
          </div>
        </header>

        <div className="gw-stage">
          <main className="gw-main gw-glass">
            <div className="gw-view-heading">
              <div>
                <p className="gw-greeting text-[#a8a19b]">{t('app.welcomeBack', { name: isHr ? t('app.hrAdmin') : t('app.rigSupervisor', { rig: profile.rig ?? '' }) })}</p>
                <h1 className="text-[#f4f0ea]">
                  {t(TAB_TITLE_KEYS[activeTab])}
                </h1>
              </div>
            </div>
            <div className="mb-8"><TabBar active={activeTab} onChange={handleTabChange} isHr={isHr} /></div>
            <div className="gw-view mt-4 text-[#f4f0ea]">{viewsEl}</div>
            <footer className="gw-footer text-[#a8a19b]"><span><i className="bg-[#d4b896]" />{t('app.liveFooter')}</span></footer>
          </main>
        </div>
      </div>
    </div>
  );
}

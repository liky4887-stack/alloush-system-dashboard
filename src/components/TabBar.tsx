import { LiquidNavbar, LiquidNavItem } from '@/components/ui/liquid-glass-navbar';
import { LayoutDashboard, Users, Palmtree, UserPlus, ShieldAlert, ShieldX, PlaneTakeoff, ClipboardList } from 'lucide-react';
import type { Tab } from '@/types';
import { useLang } from '@/i18n';
import { useMediaMatch } from '@/variants/useMediaMatch';

interface TabBarProps {
  active: Tab;
  onChange: (t: Tab) => void;
  isHr: boolean;
}

export default function TabBar({ active, onChange, isHr }: TabBarProps) {
  const { t } = useLang();
  const showDesktopNav = useMediaMatch('(min-width: 768px)');
  const tabItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    ...(isHr ? [{ id: 'overview' as Tab, label: t('tab.overview'), icon: <LayoutDashboard size={18} /> }] : []),
    { id: 'crew-change', label: t('tab.crewChange'), icon: <PlaneTakeoff size={18} /> },
    { id: 'employees', label: t('tab.employees'), icon: <Users size={18} /> },
    { id: 'vacations', label: t('tab.vacations'), icon: <Palmtree size={18} /> },
    { id: 'timesheet', label: t('tab.timesheet'), icon: <ClipboardList size={18} /> },
    ...(isHr ? [{ id: 'ended-vacations' as Tab, label: t('tab.endedVacations'), icon: <Palmtree size={18} /> }] : []),
    { id: 'emp-requests', label: t('tab.requests'), icon: <UserPlus size={18} /> },
    ...(isHr ? [
      { id: 'expiring-docs' as Tab, label: t('tab.expiringDocs'), icon: <ShieldAlert size={18} /> },
      { id: 'ended-docs' as Tab, label: t('tab.endedDocs'), icon: <ShieldX size={18} /> }
    ] : []),
  ];

  const liquidItems: LiquidNavItem[] = tabItems.map(t => ({
    label: t.label,
    icon: t.icon,
    fx: 'pop'
  }));

  const activeIndex = tabItems.findIndex(t => t.id === active);

  return (
    <div className="flex justify-center mb-6 px-2 md:px-4 w-full">
      <div className="flex md:hidden w-full overflow-x-auto py-2 px-1 gap-1 snap-x hide-scrollbar">
        {tabItems.map((t) => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`snap-center flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 border ${
              active === t.id
                ? 'bg-[#d4b896] text-[#2a241f] border-[#d4b896] shadow-[0_4px_12px_rgba(212,184,150,0.3)]'
                : 'bg-[#1C1815]/80 backdrop-blur-md text-[#a8a19b] border-[#524a43]/50 hover:text-[#f4f0ea]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {showDesktopNav && <div className="hidden md:block max-w-full overflow-x-auto hide-scrollbar">
        <LiquidNavbar
          items={liquidItems}
          active={activeIndex !== -1 ? activeIndex : 0}
          onChange={(i) => onChange(tabItems[i].id)}
          tone="dark"
          sound={true}
        />
      </div>}
    </div>
  );
}

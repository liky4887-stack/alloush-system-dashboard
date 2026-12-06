import { useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Employee } from '@/types';
import { useLang } from '@/i18n';
import { ShieldAlert, Calendar, HeartPulse, Check, Edit2, Loader2, X, Search, CalendarDays, Filter } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function ExpiringDocsTab({ employees, onRefresh }: { employees: Employee[], onRefresh: () => void }) {
  const { t } = useLang();
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState('30'); // '30', '60', '90', 'all', 'custom'
  
  const [targetDate, setTargetDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editAuthDate, setEditAuthDate] = useState('');
  const [editHealthDate, setEditHealthDate] = useState('');

  const handleQuickFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setQuickFilter(val);
    const d = new Date();
    if (val === '30') {
      d.setDate(d.getDate() + 30);
      setTargetDate(d.toISOString().split('T')[0]);
    } else if (val === '60') {
      d.setDate(d.getDate() + 60);
      setTargetDate(d.toISOString().split('T')[0]);
    } else if (val === '90') {
      d.setDate(d.getDate() + 90);
      setTargetDate(d.toISOString().split('T')[0]);
    } else if (val === 'all') {
      setTargetDate('');
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTargetDate(e.target.value);
    setQuickFilter('custom');
  };

  const displayedEmployees = useMemo(() => {
    let activeDocs = employees.filter(emp => emp.auth_status === 'active');
    
    if (search) {
      activeDocs = activeDocs.filter(emp =>
        emp.name.includes(search) || emp.employee_number.includes(search)
      );
    }

    if (targetDate) {
      const targetTime = new Date(targetDate).getTime() + (24 * 60 * 60 * 1000 - 1); 
      activeDocs = activeDocs.filter(emp => {
        const getEarliest = (e: Employee) => {
          const auth = e.auth_expiry_date ? new Date(e.auth_expiry_date).getTime() : Infinity;
          const health = e.health_cert_expiry_date ? new Date(e.health_cert_expiry_date).getTime() : Infinity;
          return Math.min(auth, health);
        };
        
        const earliest = getEarliest(emp);
        if (earliest === Infinity) return false;
        return earliest <= targetTime;
      });
    }

    activeDocs.sort((a, b) => {
      const getEarliest = (e: Employee) => {
        const auth = e.auth_expiry_date ? new Date(e.auth_expiry_date).getTime() : Infinity;
        const health = e.health_cert_expiry_date ? new Date(e.health_cert_expiry_date).getTime() : Infinity;
        return Math.min(auth, health);
      };
      return getEarliest(a) - getEarliest(b);
    });

    return activeDocs;
  }, [employees, search, targetDate]);

  const getDaysLeft = (dateString?: string | null) => {
    if (!dateString) return null;
    const diffTime = new Date(dateString).getTime() - new Date().getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleEndAuth = async (emp: Employee) => {
    if (!window.confirm(t('xd.confirmEnd', { name: emp.name }))) return;
    setActionLoading(emp.id);
    const { error } = await supabase.from('employees').update({ auth_status: 'ended' }).eq('id', emp.id);
    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    onRefresh();
  };

  const openEdit = (emp: Employee) => {
    setEditingEmp(emp);
    setEditAuthDate(emp.auth_expiry_date || '');
    setEditHealthDate(emp.health_cert_expiry_date || '');
  };

  const handleExtend = async () => {
    if (!editingEmp) return;
    setEditLoading(true);
    const { error } = await supabase.from('employees').update({
      auth_expiry_date: editAuthDate || null,
      health_cert_expiry_date: editHealthDate || null
    }).eq('id', editingEmp.id);
    setEditLoading(false);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    setEditingEmp(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center bg-[#2a241f] p-6 rounded-xl border border-[#524a43] shadow-lg gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500/20 p-3 rounded-lg text-amber-500">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#f4f0ea] flex items-center gap-3">
              {t('xd.title')}
              <span className="bg-amber-900/30 text-amber-500 px-3 py-1 rounded-full text-sm font-bold border border-amber-900/50">
                {t('common.employeeCount', { n: displayedEmployees.length })}
              </span>
            </h2>
            <p className="text-sm text-[#a8a19b]">{t('xd.sorted')}</p>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 w-full xl:w-auto">
          <div className="relative flex-1 lg:w-56">
            <Search className="absolute end-3 top-2.5 text-[#a8a19b]" size={16} />
            <input
              type="text"
              placeholder={t('common.searchByNameOrNumber')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#2a241f] border border-[#524a43] rounded-lg py-2 ps-9 pe-3 text-sm text-[#f4f0ea] focus:outline-none focus:border-[#d4b896] placeholder-[#a8a19b]"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Filter className="absolute end-3 top-2.5 text-[#a8a19b]" size={16} />
              <select
                value={quickFilter}
                onChange={handleQuickFilterChange}
                className="w-full sm:w-auto bg-[#2a241f] border border-[#524a43] rounded-lg py-2 ps-9 pe-3 text-sm text-[#f4f0ea] focus:outline-none focus:border-[#d4b896] appearance-none cursor-pointer"
              >
                <option value="30">{t('xd.within30')}</option>
                <option value="60">{t('xd.within60')}</option>
                <option value="90">{t('xd.within90')}</option>
                <option value="all">{t('xd.showAll')}</option>
                <option value="custom" disabled>{t('xd.customDate')}</option>
              </select>
            </div>

            <div className="relative">
              <CalendarDays className="absolute end-3 top-2.5 text-[#a8a19b]" size={16} />
              <input
                type="date"
                value={targetDate}
                onChange={handleDateChange}
                className="w-full sm:w-auto bg-[#2a241f] border border-[#524a43] rounded-lg py-2 ps-9 pe-3 text-sm text-[#f4f0ea] focus:outline-none focus:border-[#d4b896] cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {displayedEmployees.length === 0 ? (
          <div className="text-center text-[#a8a19b] py-12 bg-[#3a332d] rounded-xl border border-[#524a43]">
            {t('xd.noneBefore')}
          </div>
        ) : (
          displayedEmployees.map(emp => {
            const authDays = getDaysLeft(emp.auth_expiry_date);
            const healthDays = getDaysLeft(emp.health_cert_expiry_date);

            const authColor = authDays !== null && authDays <= 7 ? 'text-red-500 bg-red-900/20 border-red-500/30' :
                              authDays !== null && authDays <= 30 ? 'text-amber-500 bg-amber-900/20 border-amber-500/30' :
                              'text-emerald-400 bg-emerald-900/20 border-emerald-500/30';

            const healthColor = healthDays !== null && healthDays <= 7 ? 'text-red-500 bg-red-900/20 border-red-500/30' :
                                healthDays !== null && healthDays <= 30 ? 'text-amber-500 bg-amber-900/20 border-amber-500/30' :
                                'text-emerald-400 bg-emerald-900/20 border-emerald-500/30';

            return (
              <div key={emp.id} className="bg-[#3a332d] border border-[#524a43] rounded-xl p-5 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-colors hover:border-[#d4b896]/50">
                <div>
                  <div className="font-bold text-[#f4f0ea] text-lg">{emp.name}</div>
                  <div className="text-[#a8a19b] text-sm font-mono mt-1">{emp.employee_number} • {emp.rig}</div>
                </div>

                <div className="flex flex-wrap gap-3 w-full md:w-auto">
                  <div className={`flex items-center gap-3 px-4 py-2 rounded-lg border ${authColor}`}>
                    <Calendar size={18} />
                    <div className="flex flex-col">
                      <span className="text-xs opacity-80">{t('xd.authExpiry')}</span>
                      <span className="font-bold text-sm">{emp.auth_expiry_date || t('common.notRecorded')}</span>
                    </div>
                    {authDays !== null && (
                      <span className="font-bold text-xs ml-2 bg-black/20 px-2 py-1 rounded">
                        {authDays > 0 ? t('xd.daysLeft', { n: authDays }) : t('xd.daysOverdue', { n: Math.abs(authDays) })}
                      </span>
                    )}
                  </div>

                  <div className={`flex items-center gap-3 px-4 py-2 rounded-lg border ${healthColor}`}>
                    <HeartPulse size={18} />
                    <div className="flex flex-col">
                      <span className="text-xs opacity-80">{t('xd.healthCert')}</span>
                      <span className="font-bold text-sm">{emp.health_cert_expiry_date || t('common.notRecorded')}</span>
                    </div>
                    {healthDays !== null && (
                      <span className="font-bold text-xs ml-2 bg-black/20 px-2 py-1 rounded">
                        {healthDays > 0 ? t('xd.daysLeft', { n: healthDays }) : t('xd.daysOverdue', { n: Math.abs(healthDays) })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                  <button onClick={() => openEdit(emp)} className="px-4 py-2 bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold rounded-lg text-sm transition-colors flex items-center gap-2">
                    <Edit2 size={16} /> {t('xd.renew')}
                  </button>
                  <button onClick={() => handleEndAuth(emp)} disabled={actionLoading === emp.id} className="px-4 py-2 bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-900/50 font-bold rounded-lg text-sm transition-colors flex items-center gap-2 disabled:opacity-50">
                    {actionLoading === emp.id ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {t('xd.end')}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {editingEmp && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('xd.renewTitle')}</h3>
              <button onClick={() => setEditingEmp(null)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>

            <div className="text-sm text-zinc-400 mb-4">{editingEmp.name}</div>

            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-1">{t('xd.newAuthDate')}</label>
              <input type="date" value={editAuthDate} onChange={e => setEditAuthDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-1">{t('xd.newHealthDate')}</label>
              <input type="date" value={editHealthDate} onChange={e => setEditHealthDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
            </div>

            <div className="pt-4 flex justify-end gap-3 mt-4 border-t border-[#524a43]">
              <button onClick={() => setEditingEmp(null)} className="px-4 py-2 text-[#a8a19b] hover:text-[#f4f0ea]">{t('common.cancel')}</button>
              <button onClick={handleExtend} disabled={editLoading} className="bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2">
                {editLoading ? <Loader2 className="animate-spin" size={16} /> : t('xd.saveRenewal')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

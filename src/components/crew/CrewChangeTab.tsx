import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import { watchTables } from '@/lib/realtimeHub';
import { CrewChangeRow, Employee } from '@/types';
import { useLang } from '@/i18n';
import { Loader2, PlaneLanding, PlaneTakeoff, CalendarDays, Edit2, Plus, X, CheckSquare } from 'lucide-react';

interface Props {
  isHr: boolean;
  userRig: string | null;
  employees: Employee[];
  onRefresh: () => void;
}

export default function CrewChangeTab({ isHr, userRig, employees, onRefresh }: Props) {
  const { t } = useLang();
  const [rows, setRows] = useState<CrewChangeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  // HR multi-select: confirm departure/return for several employees at once.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Modals state
  const [isAdding, setIsAdding] = useState(false);
  const [editingReq, setEditingReq] = useState<CrewChangeRow | null>(null);
  
  // Form state
  const [search, setSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchCrewChange = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('v_crew_change').select('*').order('start_date', { ascending: true });
    if (!isHr && userRig) query = query.eq('rig', userRig);

    const { data, error } = await query;
    if (!error && data) {
      setRows(data as CrewChangeRow[]);
    }
    setLoading(false);
  }, [isHr, userRig]);

  useEffect(() => {
    fetchCrewChange();
    return watchTables(['vacation_requests'], fetchCrewChange);
  }, [fetchCrewChange]);

  const handleSignOff = async (id: string) => {
    if (!window.confirm(t('cc.confirmSignOff'))) return;
    setActionLoading(id);
    const { error } = await supabase.rpc('hr_sign_off_vacation', { p_request_id: id });
    setActionLoading(null);
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else { fetchCrewChange(); onRefresh(); }
  };

  const handleSignOn = async (id: string) => {
    if (!window.confirm(t('cc.confirmSignOn'))) return;
    setActionLoading(id);
    const { error } = await supabase.rpc('hr_sign_on_vacation', { p_request_id: id });
    setActionLoading(null);
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else { fetchCrewChange(); onRefresh(); }
  };

  const handleAddVacation = async () => {
    if (!selectedEmp || !startDate || !endDate) return alert(t('cc.selectEmpAndDates'));
    setActionLoading('new');
    
    // نضيف الطلب كـ approved مباشرة عشان يظهر في الكرو تشينج
    const { error } = await supabase.from('vacation_requests').insert({
      employee_number: selectedEmp.employee_number,
      employee_name: selectedEmp.name,
      rig: selectedEmp.rig || 'UNASSIGNED',
      requested_by: (await supabase.auth.getUser()).data.user?.id,
      status: 'approved',
      start_date: startDate,
      end_date: endDate
    });

    setActionLoading(null);
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else {
      setIsAdding(false);
      setSelectedEmp(null);
      setSearch('');
      setStartDate('');
      setEndDate('');
      fetchCrewChange();
      onRefresh();
    }
  };

  const handleEditVacation = async () => {
    if (!editingReq || !startDate || !endDate) return;
    setActionLoading('edit');
    const { error } = await supabase.rpc('hr_set_vacation_schedule', {
      p_request_id: editingReq.id,
      p_start_date: startDate,
      p_end_date: endDate
    });
    setActionLoading(null);
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else {
      setEditingReq(null);
      fetchCrewChange();
      onRefresh();
    }
  };

  const openEditModal = (req: CrewChangeRow) => {
    setEditingReq(req);
    setStartDate(req.start_date || '');
    setEndDate(req.end_date || '');
  };

  const departures = rows.filter(r => r.phase === 'upcoming_departure');
  const returns = rows.filter(r => r.phase === 'on_vacation');

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleGroup = (ids: string[]) => setSelectedIds(prev => ids.every(id => prev.includes(id)) ? prev.filter(x => !ids.includes(x)) : [...new Set([...prev, ...ids])]);

  // Runs the same per-row RPC the single buttons use, once per selected row.
  // Each row is its own transaction; failures are counted and reported.
  const handleBulk = async (phase: 'off' | 'on') => {
    const targets = (phase === 'off' ? departures : returns).filter(r => selectedIds.includes(r.id));
    if (targets.length === 0) return;
    if (!window.confirm(t(phase === 'off' ? 'cc.confirmBulkSignOff' : 'cc.confirmBulkSignOn', { n: targets.length }))) return;
    setBulkLoading(true);
    let ok = 0, fail = 0, lastErr = '';
    for (const r of targets) {
      const { error } = await supabase.rpc(phase === 'off' ? 'hr_sign_off_vacation' : 'hr_sign_on_vacation', { p_request_id: r.id });
      if (error) { fail++; lastErr = error.message; } else ok++;
    }
    setBulkLoading(false);
    setSelectedIds(prev => prev.filter(id => !targets.some(r => r.id === id)));
    if (fail > 0) alert(t('cc.bulkResult', { ok, fail }) + ' ' + lastErr);
    fetchCrewChange();
    onRefresh();
  };
  
  const filteredEmployees = search.length >= 2 
    ? employees.filter(e => e.name.includes(search) || e.employee_number.includes(search))
    : [];

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-[#d4b896]" size={32} /></div>;

  return (
    <div className="space-y-8">
      {isHr && (
        <div className="flex justify-end">
          <button onClick={() => { setIsAdding(true); setSelectedEmp(null); setStartDate(''); setEndDate(''); setSearch(''); }} className="bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 shadow-md">
            <Plus size={18} /> {t('cc.addVacation')}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* قسم المسافرين */}
        <div className="bg-[#3a332d] border border-[#524a43] rounded-xl overflow-hidden shadow-lg">
          <div className="bg-[#2a241f] px-6 py-4 border-b border-[#524a43] flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#f4f0ea] flex items-center gap-2">
              <PlaneTakeoff className="text-amber-500" />
              {t('cc.departingTitle')}
            </h2>
            <div className="flex items-center gap-3">
              {isHr && departures.length > 0 && (
                <label className="flex items-center gap-1.5 text-xs text-[#a8a19b] cursor-pointer select-none">
                  <input type="checkbox" checked={departures.length > 0 && departures.every(r => selectedIds.includes(r.id))} onChange={() => toggleGroup(departures.map(r => r.id))} className="w-4 h-4 rounded border-[#524a43] bg-[#3a332d] accent-[#d4b896]" />
                  {t('cc.selectAll')}
                </label>
              )}
              <span className="bg-amber-900/30 text-amber-400 text-xs font-bold px-3 py-1 rounded-full border border-amber-900/50">{t('common.employeeCount', { n: departures.length })}</span>
            </div>
          </div>
          {isHr && departures.some(r => selectedIds.includes(r.id)) && (
            <div className="px-4 py-2 bg-amber-900/10 border-b border-[#524a43] flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400">{t('cc.selectedCount', { n: departures.filter(r => selectedIds.includes(r.id)).length })}</span>
              <button onClick={() => handleBulk('off')} disabled={bulkLoading} className="bg-amber-600/20 hover:bg-amber-600/40 text-amber-500 border border-amber-600/50 px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5">
                {bulkLoading ? <Loader2 className="animate-spin" size={14} /> : <CheckSquare size={14} />} {t('cc.confirmDepartureSelected', { n: departures.filter(r => selectedIds.includes(r.id)).length })}
              </button>
            </div>
          )}
          <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
            {departures.length === 0 ? (
              <div className="text-center text-[#a8a19b] py-8">{t('cc.noDepartures')}</div>
            ) : (
              departures.map(req => (
                <div key={req.id} className="bg-[#2a241f] p-4 rounded-lg border border-[#524a43] flex justify-between items-center">
                  <div className="flex items-start gap-3">
                    {isHr && (
                      <input type="checkbox" checked={selectedIds.includes(req.id)} onChange={() => toggleSelect(req.id)} className="mt-1 w-4 h-4 rounded border-[#524a43] bg-[#3a332d] accent-[#d4b896] cursor-pointer" aria-label={req.employee_name} />
                    )}
                    <div>
                      <div className="font-bold text-[#f4f0ea]">{req.employee_name}</div>
                      <div className="text-sm text-[#a8a19b] font-mono">{req.employee_number} • {req.rig}</div>
                      <div className="text-xs text-amber-400 mt-2 flex items-center gap-1">
                        <CalendarDays size={14} />
                        {req.start_date ? `${t('common.departureDate')}: ${req.start_date}` : t('cc.noDateSet')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isHr && (
                      <>
                        <button onClick={() => openEditModal(req)} className="p-2 bg-[#3a332d] hover:bg-[#524a43] text-[#d4b896] rounded-lg transition-colors" title={t('cc.editDates')}>
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleSignOff(req.id)} disabled={actionLoading === req.id} className="bg-amber-600/20 hover:bg-amber-600/40 text-amber-500 border border-amber-600/50 px-4 py-2 rounded-lg text-sm font-bold transition-all disabled:opacity-50">
                          {actionLoading === req.id ? <Loader2 className="animate-spin" size={16} /> : t('cc.confirmDeparture')}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* قسم الراجعين */}
        <div className="bg-[#3a332d] border border-[#524a43] rounded-xl overflow-hidden shadow-lg">
          <div className="bg-[#2a241f] px-6 py-4 border-b border-[#524a43] flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#f4f0ea] flex items-center gap-2">
              <PlaneLanding className="text-emerald-500" />
              {t('cc.returningTitle')}
            </h2>
            <div className="flex items-center gap-3">
              {isHr && returns.length > 0 && (
                <label className="flex items-center gap-1.5 text-xs text-[#a8a19b] cursor-pointer select-none">
                  <input type="checkbox" checked={returns.length > 0 && returns.every(r => selectedIds.includes(r.id))} onChange={() => toggleGroup(returns.map(r => r.id))} className="w-4 h-4 rounded border-[#524a43] bg-[#3a332d] accent-[#d4b896]" />
                  {t('cc.selectAll')}
                </label>
              )}
              <span className="bg-emerald-900/30 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full border border-emerald-900/50">{t('common.employeeCount', { n: returns.length })}</span>
            </div>
          </div>
          {isHr && returns.some(r => selectedIds.includes(r.id)) && (
            <div className="px-4 py-2 bg-emerald-900/10 border-b border-[#524a43] flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400">{t('cc.selectedCount', { n: returns.filter(r => selectedIds.includes(r.id)).length })}</span>
              <button onClick={() => handleBulk('on')} disabled={bulkLoading} className="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-600/50 px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5">
                {bulkLoading ? <Loader2 className="animate-spin" size={14} /> : <CheckSquare size={14} />} {t('cc.confirmReturnSelected', { n: returns.filter(r => selectedIds.includes(r.id)).length })}
              </button>
            </div>
          )}
          <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
            {returns.length === 0 ? (
              <div className="text-center text-[#a8a19b] py-8">{t('cc.noOnVacation')}</div>
            ) : (
              returns.map(req => (
                <div key={req.id} className="bg-[#2a241f] p-4 rounded-lg border border-[#524a43] flex justify-between items-center">
                  <div className="flex items-start gap-3">
                    {isHr && (
                      <input type="checkbox" checked={selectedIds.includes(req.id)} onChange={() => toggleSelect(req.id)} className="mt-1 w-4 h-4 rounded border-[#524a43] bg-[#3a332d] accent-[#d4b896] cursor-pointer" aria-label={req.employee_name} />
                    )}
                    <div>
                      <div className="font-bold text-[#f4f0ea]">{req.employee_name}</div>
                      <div className="text-sm text-[#a8a19b] font-mono">{req.employee_number} • {req.rig}</div>
                      <div className="text-xs text-emerald-400 mt-2 flex flex-col gap-1">
                      <span className="flex items-center gap-1"><CalendarDays size={14} /> {t('cc.left')}: {req.actual_start_date}</span>
                      <span>{t('cc.spent', { n: req.days_on_vacation ?? 0 })}</span>
                      </div>
                    </div>
                  </div>
                  {isHr && (
                    <button onClick={() => handleSignOn(req.id)} disabled={actionLoading === req.id} className="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-600/50 px-4 py-2 rounded-lg text-sm font-bold transition-all disabled:opacity-50">
                      {actionLoading === req.id ? <Loader2 className="animate-spin" size={16} /> : t('cc.confirmReturn')}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {isAdding && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('cc.addManually')}</h3>
              <button onClick={() => setIsAdding(false)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            
            <div className="relative">
              <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('cc.searchEmployee')}</label>
              <input type="text" placeholder={t('common.searchByNameOrNumber')} value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" />
              {search.length >= 2 && !selectedEmp && (
                <div className="absolute z-10 w-full mt-1 bg-[#1C1815] border border-[#524a43] rounded-lg max-h-40 overflow-y-auto shadow-xl">
                  {filteredEmployees.map(emp => (
                    <div key={emp.id} onClick={() => { setSelectedEmp(emp); setSearch(emp.name); }} className="p-2.5 hover:bg-[#3a332d] cursor-pointer text-sm text-[#f4f0ea] border-b border-[#524a43]/50 last:border-0">
                      {emp.name} - {emp.employee_number} ({emp.rig})
                    </div>
                  ))}
                </div>
              )}
              {selectedEmp && (
                <div className="mt-2 p-3 bg-[#3a332d] rounded-lg border border-[#524a43] text-sm text-[#f4f0ea]">
                  {t('cc.selected')} <span className="font-bold">{selectedEmp.name}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.departureDate')}</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea]" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.returnDate')}</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea]" style={{ colorScheme: 'dark' }} />
              </div>
            </div>

            <button onClick={handleAddVacation} disabled={actionLoading === 'new' || !selectedEmp || !startDate || !endDate} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 disabled:opacity-50">
              {actionLoading === 'new' ? <Loader2 className="animate-spin" size={18} /> : t('cc.saveVacation')}
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Modal */}
      {editingReq && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('cc.editVacationDates')}</h3>
              <button onClick={() => setEditingReq(null)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            
            <div className="text-sm text-[#a8a19b] mb-4">{editingReq.employee_name}</div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.departureDate')}</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea]" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.returnDate')}</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea]" style={{ colorScheme: 'dark' }} />
              </div>
            </div>

            <button onClick={handleEditVacation} disabled={actionLoading === 'edit'} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4">
              {actionLoading === 'edit' ? <Loader2 className="animate-spin" size={18} /> : t('common.saveChanges')}
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

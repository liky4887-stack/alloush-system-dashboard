import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Employee } from '@/types';
import { ChevronDown, ChevronRight, Search, UserPlus, Phone, X, Loader2, Edit2, Palmtree, UserMinus, Download, AlertCircle, Trash2, ArrowRightLeft, ShieldAlert, HeartPulse } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { NATIONALITIES } from '@/lib/constants';
import { ALL_RIGS, normalizeRig } from '@/lib/rigs';
import { useLang, rigLabel } from '@/i18n';

interface Props {
  employees: Employee[];
  onRefresh: () => void;
  isHr: boolean;
  userRig: string | null;
  initialRig?: string | null;
}

export default function EmployeesTab({ employees, onRefresh, isHr, userRig, initialRig }: Props) {
  const { t } = useLang();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'position' | 'number'>('name');
  const [expandedRigs, setExpandedRigs] = useState<string[]>(userRig ? [userRig] : []);
  const [showContact, setShowContact] = useState(false);
  const [activeVacations, setActiveVacations] = useState<string[]>([]);
  const [vacationLoading, setVacationLoading] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkTransferModal, setBulkTransferModal] = useState(false);
  const [bulkTargetRig, setBulkTargetRig] = useState('B2');

  const [isAdding, setIsAdding] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');
  const [addForm, setAddForm] = useState({ name: '', employee_number: '', position: '', nationality: '', customNationality: '', rig: userRig || 'B2', joining_date: '', auth_expiry_date: '', health_cert_expiry_date: '' });

  const [isAddingReq, setIsAddingReq] = useState(false);
  const [addReqLoading, setAddReqLoading] = useState(false);
  const [addReqForm, setAddReqForm] = useState({ name: '', employee_number: '', position: '', nationality: '', customNationality: '' });
  const [searchResults, setSearchResults] = useState<Employee[]>([]);
  const [searchReq, setSearchReq] = useState('');

  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({ name: '', employee_number: '', position: '', nationality: '', customNationality: '', rig: '', is_suspended: false, joining_date: '', auth_expiry_date: '', health_cert_expiry_date: '' });

  // Supervisor Auth/Health Edit State
  const [editingAuthEmp, setEditingAuthEmp] = useState<Employee | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authDate, setAuthDate] = useState('');
  
  const [requestingHealthEmp, setRequestingHealthEmp] = useState<Employee | null>(null);
  const [healthRequestLoading, setHealthRequestLoading] = useState(false);
  const [proposedHealthDate, setProposedHealthDate] = useState('');

  const fetchActiveVacations = async () => {
    const { data } = await supabase.from('vacation_requests').select('employee_number').in('status', ['pending', 'approved']);
    if (data) setActiveVacations(data.map(r => r.employee_number));
  };

  useEffect(() => {
    fetchActiveVacations();
  }, []);

  useEffect(() => {
    if (initialRig) setExpandedRigs(prev => prev.includes(initialRig) ? prev : [...prev, initialRig]);
  }, [initialRig]);

  useEffect(() => {
    if (!isAddingReq || searchReq.trim().length < 2) { setSearchResults([]); return; }
    const timer = setTimeout(() => {
      supabase.rpc('supervisor_search_employees', { p_query: searchReq.trim() }).then(({ data, error }) => {
        setSearchResults(error || !data ? [] : (data as Employee[]));
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [isAddingReq, searchReq]);

  const toggleRig = (rig: string) => setExpandedRigs(prev => prev.includes(rig) ? prev.filter(r => r !== rig) : [...prev, rig]);

  const filtered = employees.filter(e => e.name.includes(search) || e.employee_number.includes(search) || (e.position && e.position.toLowerCase().includes(search.toLowerCase())));

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'position') return (a.position || '').localeCompare(b.position || '', 'ar') || a.name.localeCompare(b.name, 'ar');
    if (sortBy === 'number') return a.employee_number.localeCompare(b.employee_number, undefined, { numeric: true });
    return a.name.localeCompare(b.name, 'ar');
  });

  const grouped = sorted.reduce((acc, emp) => {
    const rig = normalizeRig(emp.rig);
    if (!acc[rig]) acc[rig] = [];
    acc[rig].push(emp);
    return acc;
  }, {} as Record<string, Employee[]>);

  const assignedRigs = ALL_RIGS.filter(rig => rig !== 'UNASSIGNED' && grouped[rig] && grouped[rig].length > 0);
  const unassignedEmployees = grouped['UNASSIGNED'] || [];

  const handleSelectAll = (rigEmployees: Employee[]) => {
    const rigIds = rigEmployees.map(e => e.id);
    const allSelected = rigIds.every(id => selectedIds.includes(id));
    if (allSelected) setSelectedIds(prev => prev.filter(id => !rigIds.includes(id)));
    else setSelectedIds(prev => [...new Set([...prev, ...rigIds])]);
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(t('emp.confirmDeleteSelected', { n: selectedIds.length }))) return;
    const typed = window.prompt(t('common.typeCountToConfirm', { n: selectedIds.length }));
    if (typed === null || typed.trim() !== String(selectedIds.length)) return;
    setBulkLoading(true);
    const { error } = await supabase.rpc('hr_bulk_delete_employees', { p_employee_ids: selectedIds });
    setBulkLoading(false);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    setSelectedIds([]);
    onRefresh();
  };

  const handleBulkTransfer = async () => {
    setBulkLoading(true);
    const { error } = await supabase.rpc('hr_bulk_transfer_employees', { p_employee_ids: selectedIds, p_target_rig: bulkTargetRig });
    setBulkLoading(false);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    setSelectedIds([]);
    setBulkTransferModal(false);
    onRefresh();
  };

  const handleRemoveAll = async (rig: string) => {
    if (!window.confirm(t('emp.confirmRemoveAll', { rig }))) return;
    setBulkLoading(true);
    const { error } = await supabase.rpc('hr_remove_all_from_rig', { p_rig: rig });
    setBulkLoading(false);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    onRefresh();
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError('');
    const finalNat = addForm.nationality === 'OTHER' ? addForm.customNationality : addForm.nationality;
    const { error } = await supabase.from('employees').insert({ 
      name: addForm.name, employee_number: addForm.employee_number, position: addForm.position, nationality: finalNat, rig: addForm.rig, joining_date: addForm.joining_date,
      auth_expiry_date: addForm.auth_expiry_date || null, health_cert_expiry_date: addForm.health_cert_expiry_date || null
    });
    setAddLoading(false);
    if (error) {
      if (error.code === '23505') return setAddError(t('emp.numberUsed'));
      return setAddError(error.message);
    }
    setIsAdding(false);
    setAddForm({ name: '', employee_number: '', position: '', nationality: '', customNationality: '', rig: userRig || 'B2', joining_date: '', auth_expiry_date: '', health_cert_expiry_date: '' });
    onRefresh();
  };

  const handleAddRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userRig) return;
    if (!addReqForm.employee_number) return alert(t('emp.searchFirst'));
    setAddReqLoading(true);
    const finalNat = addReqForm.nationality === 'OTHER' ? addReqForm.customNationality : addReqForm.nationality;
    const { error } = await supabase.from('employee_requests').insert({ name: addReqForm.name, employee_number: addReqForm.employee_number, position: addReqForm.position, nationality: finalNat, rig: userRig, requested_by: (await supabase.auth.getUser()).data.user?.id, request_type: 'ADD' });
    setAddReqLoading(false);
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else {
      alert(t('emp.requestSent'));
      setIsAddingReq(false);
      setAddReqForm({ name: '', employee_number: '', position: '', nationality: '', customNationality: '' });
      setSearchReq('');
    }
  };

  const handleRemoveRequest = async (emp: Employee) => {
    const confirmed = window.confirm(t('emp.confirmRemove', { name: emp.name }));
    if (!confirmed) return;
    const { error } = await supabase.from('employee_requests').insert({ name: emp.name, employee_number: emp.employee_number, position: emp.position, nationality: emp.nationality, rig: emp.rig, requested_by: (await supabase.auth.getUser()).data.user?.id, request_type: 'REMOVE' });
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else alert(t('emp.requestSent'));
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setEditError('');
    const isCustomNat = emp.nationality && !NATIONALITIES.includes(emp.nationality);
    setEditForm({ 
      name: emp.name, 
      employee_number: emp.employee_number, 
      position: emp.position || '', 
      nationality: isCustomNat ? 'OTHER' : (emp.nationality || ''), 
      customNationality: isCustomNat ? (emp.nationality || '') : '', 
      rig: emp.rig || 'UNASSIGNED', 
      is_suspended: emp.is_suspended || false, 
      joining_date: emp.joining_date || '',
      auth_expiry_date: emp.auth_expiry_date || '',
      health_cert_expiry_date: emp.health_cert_expiry_date || ''
    });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    setEditLoading(true);
    setEditError('');
    const finalNat = editForm.nationality === 'OTHER' ? editForm.customNationality : editForm.nationality;
    const { error } = await supabase.from('employees').update({ 
      name: editForm.name, 
      employee_number: editForm.employee_number, 
      position: editForm.position, 
      nationality: finalNat, 
      rig: editForm.rig, 
      is_suspended: editForm.is_suspended, 
      joining_date: editForm.joining_date,
      auth_expiry_date: editForm.auth_expiry_date || null,
      health_cert_expiry_date: editForm.health_cert_expiry_date || null
    }).eq('id', editingEmployee.id);
    setEditLoading(false);
    if (error) {
      if (error.code === '23505') return setEditError(t('emp.numberUsedBefore'));
      return setEditError(error.message);
    }
    setEditingEmployee(null);
    onRefresh();
  };

  // Supervisor Auth Renewal Logic
  const openAuthEdit = (emp: Employee) => {
    setEditingAuthEmp(emp);
    setAuthDate(emp.auth_expiry_date || '');
  };

  const handleAuthUpdate = async () => {
    if (!editingAuthEmp) return;
    setAuthLoading(true);
    const { error } = await supabase.from('employees').update({ auth_expiry_date: authDate || null }).eq('id', editingAuthEmp.id);
    setAuthLoading(false);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    setEditingAuthEmp(null);
    onRefresh();
  };

  // Supervisor Health Cert Request Logic
  const openHealthRequest = (emp: Employee) => {
    setRequestingHealthEmp(emp);
    setProposedHealthDate(emp.health_cert_expiry_date || '');
  };

  const handleHealthRequest = async () => {
    if (!requestingHealthEmp || !proposedHealthDate) return;
    setHealthRequestLoading(true);
    
    const { error } = await supabase.from('health_cert_requests').insert({
      employee_id: requestingHealthEmp.id,
      employee_number: requestingHealthEmp.employee_number,
      employee_name: requestingHealthEmp.name,
      rig: requestingHealthEmp.rig,
      requested_by: (await supabase.auth.getUser()).data.user?.id,
      proposed_date: proposedHealthDate,
      status: 'pending'
    });

    setHealthRequestLoading(false);
    if (error) {
      alert(error.message);
    } else {
      alert(t('emp.healthSent'));
      setRequestingHealthEmp(null);
    }
  };

  const handleVacationRequest = async (emp: Employee) => {
    setVacationLoading(emp.id);
    const { error } = await supabase.from('vacation_requests').insert({ employee_number: emp.employee_number, employee_name: emp.name, rig: emp.rig, requested_by: (await supabase.auth.getUser()).data.user?.id });
    setVacationLoading(null);
    if (error) alert(t('common.errorWith', { msg: error.message }));
    else {
      alert(t('emp.vacationSent'));
      fetchActiveVacations();
    }
  };

  const handleExportCSV = () => {
    if (!isHr) return;
    const headers = ['Employee Number', 'Name', 'Position', 'Nationality', 'Rig', 'Phone', 'Status', 'Joining Date', 'Auth Expiry', 'Health Expiry'];
    const rows = employees.map(emp => [emp.employee_number || '', emp.name || '', emp.position || '', emp.nationality || '', emp.rig || '', emp.phone || '', emp.is_suspended ? 'Suspended' : 'Active', emp.joining_date || '', emp.auth_expiry_date || '', emp.health_cert_expiry_date || '']);
    const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `H&E_Employees_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderEmployeeTable = (rigEmployees: Employee[]) => (
    <div className="overflow-x-auto relative">
      <table className="w-full text-sm text-right">
        <thead className="bg-[#1C1815] text-[#d4b896] border-b border-[#524a43]">
          <tr>
            {isHr && (
              <th className="px-4 py-4 w-10 text-center">
                <input 
                  type="checkbox" 
                  checked={rigEmployees.length > 0 && rigEmployees.every(e => selectedIds.includes(e.id))}
                  onChange={() => handleSelectAll(rigEmployees)}
                  className="w-4 h-4 rounded border-[#524a43] bg-[#3a332d] text-[#d4b896] focus:ring-[#d4b896] cursor-pointer"
                />
              </th>
            )}
            <th className="px-6 py-4 font-bold tracking-wider">{t('common.name')}</th>
            <th className="px-6 py-4 font-bold tracking-wider">{t('common.employeeNumber')}</th>
            <th className="px-6 py-4 font-bold tracking-wider">{t('common.position')}</th>
            <th className="px-6 py-4 font-bold tracking-wider">{t('ov.authLabel')}</th>
            <th className="px-6 py-4 font-bold tracking-wider">{t('ov.healthLabel')}</th>
            <th className="px-6 py-4 font-bold tracking-wider">{t('common.status')}</th>
            {showContact && <th className="px-6 py-4 font-bold tracking-wider">{t('emp.phone')}</th>}
            <th className="px-6 py-4 font-bold tracking-wider text-center">{t('emp.actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#524a43]">
          {rigEmployees.map(emp => {
            const hasActiveRequest = activeVacations.includes(emp.employee_number);
            return (
              <tr key={emp.id} data-selected={selectedIds.includes(emp.id) || undefined} className={`transition-colors ${selectedIds.includes(emp.id) ? 'bg-[#524a43]/30' : 'bg-[#2a241f] hover:bg-[#4a4038]'}`}>
                {isHr && (
                  <td className="px-4 py-4 text-center">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.includes(emp.id)}
                      onChange={() => toggleSelectOne(emp.id)}
                      className="w-4 h-4 rounded border-[#524a43] bg-[#3a332d] text-[#d4b896] focus:ring-[#d4b896] cursor-pointer"
                    />
                  </td>
                )}
                <td className="px-6 py-4 text-[#f4f0ea] font-medium">
                  {emp.name}
                  {emp.auth_status === 'ended' && <span className="block text-xs text-red-400 mt-1">{t('emp.authEnded')}</span>}
                </td>
                <td className="px-6 py-4 text-[#a8a19b] font-mono">{emp.employee_number}</td>
                <td className="px-6 py-4 text-[#f4f0ea]">{emp.position}</td>
                <td className="px-6 py-4 text-[#a8a19b] font-mono text-xs">{emp.auth_expiry_date || '-'}</td>
                <td className="px-6 py-4 text-[#a8a19b] font-mono text-xs">{emp.health_cert_expiry_date || '-'}</td>
                <td className="px-6 py-4">
                  {emp.is_suspended ? <span className="text-red-400 bg-red-400/10 border border-red-400/20 px-2.5 py-1 rounded-md text-xs font-bold">{t('common.suspended')}</span> : <span className="text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-1 rounded-md text-xs font-bold">{t('common.active')}</span>}
                </td>
                {showContact && (
                  <td className="px-6 py-4 text-[#a8a19b] font-mono flex items-center gap-2">
                    <Phone size={14} className="text-[#d4b896]" /> {emp.phone || t('common.notRecorded')}
                  </td>
                )}
                <td className="px-6 py-4 text-center flex items-center justify-center gap-2">
                  {isHr ? (
                    <button onClick={() => openEdit(emp)} className="p-2 bg-[#3a332d] hover:bg-[#524a43] border border-[#524a43] text-[#d4b896] rounded-lg transition-colors shadow-sm" title={t('common.edit')}>
                      <Edit2 size={16} />
                    </button>
                  ) : (
                    <>
                      <button onClick={() => openAuthEdit(emp)} className="px-2 py-1.5 rounded-lg text-xs font-bold bg-[#3a332d] hover:bg-[#524a43] text-[#d4b896] border border-[#524a43] transition-all flex items-center gap-1 shadow-sm" title={t('emp.renewAuth')}>
                        <ShieldAlert size={14} /> {t('emp.auth')}
                      </button>
                      <button onClick={() => openHealthRequest(emp)} className="px-2 py-1.5 rounded-lg text-xs font-bold bg-[#3a332d] hover:bg-[#524a43] text-[#d4b896] border border-[#524a43] transition-all flex items-center gap-1 shadow-sm" title={t('emp.healthRequest')}>
                        <HeartPulse size={14} /> {t('emp.health')}
                      </button>
                    </>
                  )}
                  <button onClick={() => handleVacationRequest(emp)} disabled={vacationLoading === emp.id || hasActiveRequest} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${hasActiveRequest ? 'bg-[#3a332d] text-[#a8a19b] border-[#524a43] cursor-not-allowed' : 'bg-amber-600/20 text-amber-500 border-amber-600/30 hover:bg-amber-600/30'}`}>
                    {vacationLoading === emp.id ? <Loader2 size={14} className="animate-spin" /> : <Palmtree size={14} />}
                    {hasActiveRequest ? t('emp.inProgress') : t('emp.requestVacation')}
                  </button>
                  {!isHr && (
                    <button onClick={() => handleRemoveRequest(emp)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-900/20 text-red-400 border border-red-900/30 hover:bg-red-900/40 transition-all flex items-center gap-1.5 shadow-sm">
                      <UserMinus size={14} /> {t('emp.remove')}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-[#2a241f] p-4 rounded-xl border border-[#524a43] shadow-lg">
        <div className="relative w-full md:w-96">
          <Search className="absolute end-3 top-3 text-[#a8a19b]" size={18} />
          <input type="text" placeholder={t('common.searchByNameOrNumber')} value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 ps-10 pe-3 text-[#f4f0ea] focus:outline-none focus:border-[#d4b896] placeholder-[#a8a19b]" />
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto flex-wrap">
          <label className="flex items-center gap-2 text-sm text-[#f4f0ea]">
            {t('emp.sortLabel')}
            <select value={sortBy} onChange={e => setSortBy(e.target.value as 'name' | 'position' | 'number')} className="bg-[#3a332d] border border-[#524a43] rounded-lg py-1.5 px-2 text-[#f4f0ea] text-sm focus:outline-none focus:border-[#d4b896]">
              <option value="name">{t('emp.sortName')}</option>
              <option value="position">{t('emp.sortPosition')}</option>
              <option value="number">{t('emp.sortNumber')}</option>
            </select>
          </label>

          <label className="flex items-center gap-2 cursor-pointer text-sm text-[#f4f0ea]">
            <input type="checkbox" checked={showContact} onChange={e => setShowContact(e.target.checked)} className="rounded border-[#524a43] bg-[#3a332d] text-[#d4b896] focus:ring-[#d4b896]" />
            {t('emp.showPhones')}
          </label>

          {isHr && (
            <>
              <button onClick={handleExportCSV} className="bg-[#2a241f] hover:bg-[#1C1815] text-[#d4b896] border border-[#524a43] px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 shadow-sm">
                <Download size={16} /> {t('emp.exportCsv')}
              </button>
              <button onClick={() => setIsAdding(true)} className="bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] px-4 py-2 rounded-lg text-sm font-bold shadow-md transition-colors flex items-center gap-2">
                <UserPlus size={16} /> {t('emp.addEmployee')}
              </button>
            </>
          )}

          {!isHr && (
            <button onClick={() => setIsAddingReq(true)} className="bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] px-4 py-2 rounded-lg text-sm font-bold shadow-md transition-colors flex items-center gap-2">
              <UserPlus size={16} /> {t('emp.requestAddEmployee')}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4 pb-24">
        {assignedRigs.length === 0 && unassignedEmployees.length === 0 ? (
          <div className="text-center text-[#a8a19b] py-8 bg-[#2a241f] rounded-xl border border-[#524a43]">{t('emp.none')}</div>
        ) : (
          <>
            {assignedRigs.map(rig => {
              const isExpanded = expandedRigs.includes(rig);
              const rigEmployees = grouped[rig] || [];
              return (
                <div key={rig} className="bg-[#3a332d] border border-[#524a43] rounded-xl overflow-hidden shadow-xl">
                  <div className="w-full px-6 py-4 flex items-center justify-between bg-[#2a241f] hover:bg-[#4a4038] transition-colors">
                    <button onClick={() => toggleRig(rig)} className="flex items-center gap-3 flex-1">
                      <div className="bg-[#524a43] p-2 rounded-lg text-[#d4b896] shadow-sm">
                        {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                      </div>
                      <span className="text-lg font-bold text-[#f4f0ea]">{rigLabel(rig, t)}</span>
                      <span className="bg-[#1C1815] text-[#d4b896] border border-[#524a43] text-xs py-1 px-2.5 rounded-full shadow-inner">
                        {t('common.employeeCount', { n: rigEmployees.length })}
                      </span>
                    </button>
                    
                    {isHr && rigEmployees.length > 0 && (
                      <button onClick={() => handleRemoveAll(rig)} className="text-xs bg-red-900/20 text-red-400 hover:bg-red-900/40 px-3 py-1.5 rounded-lg transition-colors border border-red-900/30 flex items-center gap-1">
                        <UserMinus size={14} /> {t('emp.removeAll')}
                      </button>
                    )}
                  </div>
                  {isExpanded && (
                    <div className="border-t border-[#524a43]">
                      {renderEmployeeTable(rigEmployees)}
                    </div>
                  )}
                </div>
              );
            })}

            {unassignedEmployees.length > 0 && (
              <div className="bg-[#2a241f] border-2 border-amber-600/50 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(217,119,6,0.15)] mt-8">
                <div className="w-full px-6 py-4 flex items-center justify-between bg-amber-900/20">
                  <button onClick={() => toggleRig('UNASSIGNED')} className="flex items-center gap-3 flex-1">
                    <div className="bg-amber-600/20 p-2 rounded-lg text-amber-500 shadow-sm">
                      {expandedRigs.includes('UNASSIGNED') ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                    </div>
                    <span className="text-lg font-bold text-amber-400 flex items-center gap-2">
                      <AlertCircle size={18} /> {t('emp.unassigned')}
                    </span>
                    <span className="bg-[#1C1815] text-amber-500 border border-amber-600/30 text-xs py-1 px-2.5 rounded-full shadow-inner">
                      {t('common.employeeCount', { n: unassignedEmployees.length })}
                    </span>
                  </button>
                </div>
                {expandedRigs.includes('UNASSIGNED') && (
                  <div className="border-t border-amber-600/30">
                    {renderEmployeeTable(unassignedEmployees)}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {isHr && selectedIds.length > 0 && typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#1C1815] border border-[#524a43] shadow-[0_10px_40px_rgba(0,0,0,0.8)] rounded-2xl p-2 flex items-center gap-2 z-[150] w-[90%] md:w-auto justify-between md:justify-start">
          <div className="px-4 text-[#f4f0ea] font-bold text-sm whitespace-nowrap">
            {t('emp.selected', { n: selectedIds.length })}
          </div>
          <div className="w-px h-8 bg-[#524a43] hidden md:block"></div>
          <button onClick={() => setBulkTransferModal(true)} className="px-3 md:px-4 py-2 rounded-xl text-sm font-bold text-[#f4f0ea] hover:bg-[#524a43] transition-colors flex items-center gap-2">
            <ArrowRightLeft size={16} /> {t('emp.transfer')}
          </button>
          <button onClick={handleBulkDelete} className="px-3 md:px-4 py-2 rounded-xl text-sm font-bold text-red-400 hover:bg-red-900/30 transition-colors flex items-center gap-2">
            <Trash2 size={16} /> {t('emp.delete')}
          </button>
          <button onClick={() => setSelectedIds([])} className="p-2 rounded-xl text-sm font-bold text-[#a8a19b] hover:bg-[#3a332d] transition-colors">
            <X size={16} />
          </button>
        </div>,
        document.body
      )}

      {bulkTransferModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[110] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('emp.transferTitle', { n: selectedIds.length })}</h3>
              <button onClick={() => setBulkTransferModal(false)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-2">{t('emp.toRig')}</label>
              <select value={bulkTargetRig} onChange={e => setBulkTargetRig(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-3 px-3 text-[#f4f0ea] focus:outline-none focus:border-[#d4b896]">
                {ALL_RIGS.map(r => <option key={r} value={r}>{r === 'LAHEEB' ? t('common.laheeb') : r === 'UNASSIGNED' ? t('common.unassigned') : r}</option>)}
              </select>
            </div>
            <button onClick={handleBulkTransfer} disabled={bulkLoading} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 shadow-md">
              {bulkLoading ? <Loader2 className="animate-spin" size={18} /> : t('emp.confirmTransfer')}
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* SUPERVISOR AUTH-ONLY EDIT MODAL */}
      {editingAuthEmp && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('emp.renewAuth')}</h3>
              <button onClick={() => setEditingAuthEmp(null)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            <div className="text-sm text-[#a8a19b] mb-4">{editingAuthEmp.name} ({editingAuthEmp.employee_number})</div>
            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-2">{t('emp.newAuthExpiry')}</label>
              <input type="date" value={authDate} onChange={e => setAuthDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-3 px-3 text-[#f4f0ea] focus:outline-none focus:border-[#d4b896]" style={{ colorScheme: 'dark' }} />
            </div>
            <button onClick={handleAuthUpdate} disabled={authLoading} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 shadow-md">
              {authLoading ? <Loader2 className="animate-spin" size={18} /> : t('emp.updateAuth')}
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* SUPERVISOR HEALTH CERT REQUEST MODAL */}
      {requestingHealthEmp && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('emp.healthRequest')}</h3>
              <button onClick={() => setRequestingHealthEmp(null)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            <div className="text-sm text-[#a8a19b] mb-4">{requestingHealthEmp.name} ({requestingHealthEmp.employee_number})</div>
            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-2">{t('emp.proposedHealthDate')}</label>
              <input type="date" value={proposedHealthDate} onChange={e => setProposedHealthDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-3 px-3 text-[#f4f0ea] focus:outline-none focus:border-[#d4b896]" style={{ colorScheme: 'dark' }} />
            </div>
            <button onClick={handleHealthRequest} disabled={healthRequestLoading || !proposedHealthDate} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 shadow-md disabled:opacity-50">
              {healthRequestLoading ? <Loader2 className="animate-spin" size={18} /> : t('common.sendToHR')}
            </button>
          </div>
        </div>,
        document.body
      )}

      {isAdding && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <form onSubmit={handleAdd} className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('emp.addNew')}</h3>
              <button type="button" onClick={() => setIsAdding(false)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            {addError && <div className="bg-red-900/20 text-red-400 border border-red-900/30 p-3 rounded-lg text-sm text-center">{addError}</div>}
            <div className="space-y-3">
              <input type="text" placeholder={t('common.fullName')} required value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" />
              <input type="text" placeholder={t('common.employeeNumber')} required value={addForm.employee_number} onChange={e => setAddForm({...addForm, employee_number: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" />
              <input type="text" placeholder={t('common.position')} value={addForm.position} onChange={e => setAddForm({...addForm, position: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" />
              <select value={addForm.nationality} onChange={e => setAddForm({...addForm, nationality: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none">
                <option value="" disabled>{t('common.nationality')}</option>
                {NATIONALITIES.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
              {addForm.nationality === 'OTHER' && (
                <input type="text" placeholder={t('common.enterNationality')} required value={addForm.customNationality} onChange={e => setAddForm({...addForm, customNationality: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" />
              )}
              <select value={addForm.rig} onChange={e => setAddForm({...addForm, rig: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none">
                {ALL_RIGS.map(r => <option key={r} value={r}>{r === 'LAHEEB' ? t('common.laheeb') : r === 'UNASSIGNED' ? t('common.unassigned') : r}</option>)}
              </select>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.joiningDate')}</label>
                <input type="date" value={addForm.joining_date} onChange={e => setAddForm({...addForm, joining_date: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.authExpiryDate')}</label>
                <input type="date" value={addForm.auth_expiry_date} onChange={e => setAddForm({...addForm, auth_expiry_date: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.healthCertDate')}</label>
                <input type="date" value={addForm.health_cert_expiry_date} onChange={e => setAddForm({...addForm, health_cert_expiry_date: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
              </div>
            </div>
            <button type="submit" disabled={addLoading} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 shadow-md">
              {addLoading ? <Loader2 className="animate-spin" size={18} /> : t('common.saveEmployee')}
            </button>
          </form>
        </div>,
        document.body
      )}

      {isAddingReq && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <form onSubmit={handleAddRequest} className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('emp.requestAddTo', { rig: userRig ?? '' })}</h3>
              <button type="button" onClick={() => setIsAddingReq(false)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            <div className="relative pb-2">
              <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('emp.searchToFill')}</label>
              <input type="text" placeholder={t('common.searchByNameOrNumber')} value={searchReq} onChange={e => setSearchReq(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" />
              {searchReq.length >= 2 && !addReqForm.employee_number && (
                <div className="absolute z-10 w-full mt-1 bg-[#1C1815] border border-[#524a43] rounded-lg max-h-40 overflow-y-auto shadow-xl">
                  {searchResults.map(emp => (
                    <div key={emp.id} onClick={() => { const isCustomNat = emp.nationality && !NATIONALITIES.includes(emp.nationality); setAddReqForm({ name: emp.name, employee_number: emp.employee_number, position: emp.position || '', nationality: isCustomNat ? 'OTHER' : (emp.nationality || ''), customNationality: isCustomNat ? (emp.nationality || '') : '' }); setSearchReq(''); }} className="p-2.5 hover:bg-[#3a332d] cursor-pointer text-sm text-[#f4f0ea] border-b border-[#524a43]/50 last:border-0 transition-colors">
                      {emp.name} - {emp.employee_number} ({emp.rig})
                    </div>
                  ))}
                </div>
              )}
            </div>
            {addReqForm.employee_number && (
              <div className="bg-[#3a332d] border border-[#524a43] p-4 rounded-lg space-y-2 relative shadow-inner">
                <button type="button" onClick={() => setAddReqForm({ name: '', employee_number: '', position: '', nationality: '', customNationality: '' })} className="absolute top-2 left-2 text-[#a8a19b] hover:text-[#f4f0ea]"><X size={16} /></button>
                <div className="text-[#f4f0ea] font-bold text-lg">{addReqForm.name}</div>
                <div className="text-sm text-[#a8a19b]">{addReqForm.employee_number} • {addReqForm.position} • {addReqForm.nationality}</div>
              </div>
            )}
            <button type="submit" disabled={addReqLoading || !addReqForm.employee_number} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 shadow-md disabled:opacity-50">
              {addReqLoading ? <Loader2 className="animate-spin" size={18} /> : t('common.sendToHR')}
            </button>
          </form>
        </div>,
        document.body
      )}

      {editingEmployee && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <form onSubmit={handleEdit} className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('ov.editEmployee')}</h3>
              <button type="button" onClick={() => setEditingEmployee(null)} className="text-[#a8a19b] hover:text-[#f4f0ea]"><X size={20} /></button>
            </div>
            {editError && <div className="bg-red-900/20 text-red-400 border border-red-900/30 p-3 rounded-lg text-sm text-center">{editError}</div>}
            <div className="space-y-3">
              <div><label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.fullName')}</label><input type="text" required value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" /></div>
              <div><label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.employeeNumber')}</label><input type="text" required value={editForm.employee_number} onChange={e => setEditForm({...editForm, employee_number: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" /></div>
              <div><label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.position')}</label><input type="text" value={editForm.position} onChange={e => setEditForm({...editForm, position: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" /></div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.nationality')}</label>
                <select value={editForm.nationality} onChange={e => setEditForm({...editForm, nationality: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none">
                  <option value="" disabled>{t('common.nationality')}</option>
                  {NATIONALITIES.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                {editForm.nationality === 'OTHER' && (
                  <input type="text" placeholder={t('common.enterNationality')} required value={editForm.customNationality} onChange={e => setEditForm({...editForm, customNationality: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none mt-2" />
                )}
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.rigOrGroup')}</label>
                <select value={editForm.rig} onChange={e => setEditForm({...editForm, rig: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none">
                  {ALL_RIGS.map(r => <option key={r} value={r}>{r === 'LAHEEB' ? t('common.laheeb') : r === 'UNASSIGNED' ? t('common.unassigned') : r}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.joiningDate')}</label>
                <input type="date" value={editForm.joining_date} onChange={e => setEditForm({...editForm, joining_date: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.authExpiryDate')}</label>
                <input type="date" value={editForm.auth_expiry_date} onChange={e => setEditForm({...editForm, auth_expiry_date: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.healthCertDate')}</label>
                <input type="date" value={editForm.health_cert_expiry_date} onChange={e => setEditForm({...editForm, health_cert_expiry_date: e.target.value})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="text-xs text-[#d4b896] mb-1 block font-bold">{t('common.status')}</label>
                <select value={editForm.is_suspended ? 'true' : 'false'} onChange={e => setEditForm({...editForm, is_suspended: e.target.value === 'true'})} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:border-[#d4b896] focus:outline-none">
                  <option value="false">{t('common.active')}</option>
                  <option value="true">{t('common.suspended')}</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={editLoading} className="w-full bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 shadow-md sticky bottom-0">
              {editLoading ? <Loader2 className="animate-spin" size={18} /> : t('common.saveChanges')}
            </button>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}

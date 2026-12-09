import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import { watchTables } from '@/lib/realtimeHub';
import { VacationRequest, TravelMode } from '@/types';
import { LIBYA_DESTINATIONS, INTERNATIONAL_DESTINATIONS } from '@/lib/constants';
import { useLang } from '@/i18n';
import { Loader2, CheckCircle2, XCircle, Clock, MapPin, Plane, Hotel, X, Trash2, Ban, Undo2 } from 'lucide-react';

export default function VacationsTab({ isHr, userRig }: { isHr: boolean, userRig: string | null }) {
  const { t, destLabel } = useLang();
  const [tab, setTab] = useState<'pending' | 'approved' | 'denied' | 'cancelled'>('pending');
  const [requests, setRequests] = useState<VacationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingReq, setEditingReq] = useState<VacationRequest | null>(null);
  const [editDestination, setEditDestination] = useState('');
  const [editTravelMode, setEditTravelMode] = useState<TravelMode>('fly');
  const [editFlight, setEditFlight] = useState(false);
  const [editHotel, setEditHotel] = useState(false);
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('vacation_requests').select('*').eq('status', tab).order('start_date', { ascending: true, nullsFirst: false });
    if (!isHr && userRig) query = query.eq('rig', userRig);
    const { data } = await query;
    if (data) setRequests(data as VacationRequest[]);
    setLoading(false);
  }, [tab, isHr, userRig]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    return watchTables(['vacation_requests'], fetchRequests);
  }, [fetchRequests]);

  const handleDeny = async (id: string) => {
    setActionLoading(id);
    const { error } = await supabase.from('vacation_requests').update({ status: 'denied' }).eq('id', id);
    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    fetchRequests();
  };

  const handleStopVacation = async (id: string) => {
    if (!window.confirm(t('vac.confirmEnd'))) return;
    setActionLoading(id);
    const { error } = await supabase.from('vacation_requests').update({
      status: 'completed',
      end_date: new Date().toISOString()
    }).eq('id', id);
    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    fetchRequests();
  };

  // Cancel an approved vacation (flight cancelled / employee not travelling).
  // Status change only; reversible via handleRestoreVacation. Nothing is deleted.
  const handleCancelVacation = async (id: string) => {
    if (!window.confirm(t('vac.confirmCancel'))) return;
    setActionLoading(id);
    const { error } = await supabase.from('vacation_requests').update({ status: 'cancelled' }).eq('id', id);
    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    fetchRequests();
  };

  const handleRestoreVacation = async (id: string) => {
    if (!window.confirm(t('vac.confirmRestore'))) return;
    setActionLoading(id);
    const { error } = await supabase.from('vacation_requests').update({ status: 'approved' }).eq('id', id);
    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    fetchRequests();
  };

  const handleDeletePermanent = async (id: string) => {
    if (!window.confirm(t('vac.confirmDelete'))) return;
    setActionLoading(id);
    const { error } = await supabase.from('vacation_requests').delete().eq('id', id);
    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    fetchRequests();
  };

  const handleClearAll = async () => {
    if (!window.confirm(t('vac.confirmClearDenied'))) return;
    const typed = window.prompt(t('common.typeCountToConfirm', { n: requests.length }));
    if (typed === null || typed.trim() !== String(requests.length)) return;
    setIsClearing(true);
    const { error } = await supabase.rpc('hr_clear_vacation_requests', { p_status: 'denied' });
    setIsClearing(false);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    fetchRequests();
  };

  const openApproveModal = (req: VacationRequest) => {
    setEditingReq(req);
    setEditDestination(req.destination || '');
    setEditTravelMode((req.travel_mode as TravelMode) || 'fly');
    setEditFlight(req.flight_ticket_confirmed || false);
    setEditHotel(req.hotel_confirmed || false);
    setEditStartDate(req.start_date || new Date().toISOString().split('T')[0]);
    setEditEndDate(req.end_date ? req.end_date.split('T')[0] : '');
  };

  const handleApprove = async () => {
    if (!editingReq || !editDestination || !editStartDate || !editEndDate) return;
    setActionLoading(editingReq.id);

    // Atomic: details, route and schedule are written in one transaction.
    const { error } = await supabase.rpc('hr_approve_vacation', {
      p_request_id: editingReq.id,
      p_final_destination: editDestination,
      p_travel_mode: editTravelMode,
      p_flight_confirmed: editFlight,
      p_hotel_confirmed: editHotel,
      p_start_date: editStartDate,
      p_end_date: editEndDate
    });

    setActionLoading(null);
    if (error) return alert(t('common.errorWith', { msg: error.message }));
    setEditingReq(null);
    fetchRequests();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#524a43] pb-2 gap-4">
        <div className="flex gap-2 overflow-x-auto">
          {(['pending', 'approved', 'denied', 'cancelled'] as const).map((st) => (
            <button key={st} onClick={() => setTab(st)} className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors whitespace-nowrap flex items-center gap-2 ${tab === st ? 'bg-[#d4b896] text-[#2a241f] shadow-md' : 'text-[#a8a19b] hover:bg-[#3a332d] hover:text-[#f4f0ea]'}`}>
              {st === 'pending' && <Clock size={16} />}
              {st === 'approved' && <CheckCircle2 size={16} />}
              {st === 'denied' && <XCircle size={16} />}
              {st === 'cancelled' && <Ban size={16} />}
              {st === 'pending' ? t('common.pending') : st === 'approved' ? t('common.approvedF') : st === 'denied' ? t('common.rejectedF') : t('common.cancelledF')}
            </button>
          ))}
        </div>

        {isHr && tab === 'denied' && requests.length > 0 && (
          <button onClick={handleClearAll} disabled={isClearing} className="bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-900/50 px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
            {isClearing ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} {t('common.clearAll')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-[#d4b896]" size={32} /></div>
      ) : requests.length === 0 ? (
        <div className="text-center text-[#a8a19b] py-12 bg-[#3a332d] rounded-xl border border-[#524a43]">{t('vac.empty')}</div>
      ) : (
        <div className="grid gap-4">
          {requests.map((req) => (
            <div key={req.id} className="bg-[#3a332d] border border-[#524a43] rounded-xl p-5 shadow-lg">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="font-bold text-[#f4f0ea] text-lg">{req.employee_name}</div>
                  <div className="text-[#a8a19b] text-sm font-mono mt-1">{req.employee_number} • {req.rig}</div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border ${req.status === 'pending' ? 'bg-amber-900/20 text-amber-500 border-amber-900/30' : req.status === 'approved' ? 'bg-emerald-900/20 text-emerald-400 border-emerald-900/30' : req.status === 'cancelled' ? 'bg-gray-700/30 text-gray-300 border-gray-600/40' : 'bg-red-900/20 text-red-400 border-red-900/30'}`}>
                  {req.status === 'pending' ? <Clock size={14}/> : req.status === 'approved' ? <CheckCircle2 size={14}/> : req.status === 'cancelled' ? <Ban size={14}/> : <XCircle size={14}/>}
                  {req.status === 'pending' ? t('common.pending') : req.status === 'approved' ? t('common.approvedF') : req.status === 'cancelled' ? t('common.cancelledF') : t('common.rejectedF')}
                </div>
              </div>

              {req.status === 'approved' && (
                <div className="flex flex-wrap gap-4 text-sm text-[#f4f0ea] bg-[#2a241f] p-3 rounded-lg mb-4 border border-[#524a43]">
                  <div className="flex items-center gap-1.5"><Plane size={16} className="text-[#d4b896]"/> {req.travel_mode === 'car' ? t('vac.car') : req.travel_mode === 'fly' ? t('vac.fly') : t('vac.mixed')}</div>
                  <div className="flex items-center gap-1.5"><MapPin size={16} className="text-[#d4b896]"/> {req.route_stops?.join(' ← ')}</div>
                  <div className="flex items-center gap-1.5"><Plane size={16} className={req.flight_ticket_confirmed ? 'text-[#d4b896]' : 'text-[#a8a19b]'}/> {t('vac.ticket')}</div>
                  <div className="flex items-center gap-1.5"><Hotel size={16} className={req.hotel_confirmed ? 'text-[#d4b896]' : 'text-[#a8a19b]'}/> {t('vac.hotel')}</div>
                </div>
              )}

              {isHr && req.status === 'pending' && (
                <div className="flex flex-wrap gap-2 mt-4 border-t border-[#524a43] pt-4">
                  <button onClick={() => openApproveModal(req)} className="bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm">
                    {t('vac.approveAndDetail')}
                  </button>
                  <button onClick={() => handleDeny(req.id)} disabled={actionLoading === req.id} className="bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-900/50 px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
                    {actionLoading === req.id ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />} {t('vac.rejectRequest')}
                  </button>
                </div>
              )}

              {isHr && req.status === 'approved' && (
                <div className="flex flex-wrap gap-2 mt-4 border-t border-[#524a43] pt-4">
                  <button onClick={() => handleStopVacation(req.id)} disabled={actionLoading === req.id} className="bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-900/50 px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
                    {actionLoading === req.id ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />} {t('vac.endVacation')}
                  </button>
                  <button onClick={() => handleCancelVacation(req.id)} disabled={actionLoading === req.id} className="bg-gray-700/30 hover:bg-gray-700/50 text-gray-300 border border-gray-600/40 px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
                    {actionLoading === req.id ? <Loader2 size={16} className="animate-spin" /> : <Ban size={16} />} {t('vac.cancelVacation')}
                  </button>
                </div>
              )}

              {isHr && req.status === 'cancelled' && (
                <div className="flex flex-wrap gap-2 mt-4 border-t border-[#524a43] pt-4">
                  <button onClick={() => handleRestoreVacation(req.id)} disabled={actionLoading === req.id} className="bg-emerald-900/30 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-900/50 px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
                    {actionLoading === req.id ? <Loader2 size={16} className="animate-spin" /> : <Undo2 size={16} />} {t('vac.restoreToApproved')}
                  </button>
                </div>
              )}

              {isHr && req.status === 'denied' && (
                <div className="flex flex-wrap gap-2 mt-4 border-t border-[#524a43] pt-4">
                  <button onClick={() => handleDeletePermanent(req.id)} disabled={actionLoading === req.id} className="bg-[#2a241f] hover:bg-[#1C1815] text-[#a8a19b] border border-[#524a43] px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
                    {actionLoading === req.id ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />} {t('common.deleteFinal')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editingReq && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-[#2a241f] rounded-xl border border-[#524a43] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-[#524a43] pb-3">
              <h3 className="text-lg font-bold text-[#f4f0ea]">{t('vac.travelDetails')}</h3>
              <button onClick={() => setEditingReq(null)} className="text-[#a8a19b] hover:text-[#f4f0ea] transition-colors"><X size={20} /></button>
            </div>

            <div className="text-sm text-[#a8a19b] mb-4 font-mono">{editingReq.employee_name} ({editingReq.employee_number})</div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#d4b896] mb-1">{t('vac.expectedDeparture')}</label>
                <input type="date" value={editStartDate} onChange={e => setEditStartDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea]" style={{ colorScheme: 'dark' }} />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#d4b896] mb-1">{t('vac.expectedReturn')}</label>
                <input type="date" value={editEndDate} onChange={e => setEditEndDate(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea]" style={{ colorScheme: 'dark' }} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-1">{t('vac.finalDestination')}</label>
              <select value={editDestination} onChange={e => setEditDestination(e.target.value)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:outline-none focus:border-[#d4b896] appearance-none">
                <option value="" disabled>{t('vac.chooseDestination')}</option>
                <optgroup label={t('vac.insideLibya')}>{LIBYA_DESTINATIONS.map(d => <option key={d} value={d}>{destLabel(d)}</option>)}</optgroup>
                <optgroup label={t('vac.international')}>{INTERNATIONAL_DESTINATIONS.map(d => <option key={d} value={d}>{destLabel(d)}</option>)}</optgroup>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#d4b896] mb-1">{t('vac.travelMode')}</label>
              <select value={editTravelMode} onChange={e => setEditTravelMode(e.target.value as TravelMode)} className="w-full bg-[#3a332d] border border-[#524a43] rounded-lg py-2 px-3 text-[#f4f0ea] focus:outline-none focus:border-[#d4b896] appearance-none">
                <option value="fly">{t('vac.directFlight')}</option>
                <option value="road_half_fly">{t('vac.halfRoad')}</option>
                <option value="car">{t('vac.byCar')}</option>
              </select>
            </div>

            <div className="flex gap-6 mt-2">
              <label className="flex items-center gap-2 cursor-pointer text-[#f4f0ea]">
                <input type="checkbox" checked={editFlight} onChange={e => setEditFlight(e.target.checked)} className="w-4 h-4 rounded border-[#524a43] bg-[#3a332d] text-[#d4b896] focus:ring-[#d4b896]" />
                <Plane size={16} /> {t('vac.confirmTicket')}
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[#f4f0ea]">
                <input type="checkbox" checked={editHotel} onChange={e => setEditHotel(e.target.checked)} className="w-4 h-4 rounded border-[#524a43] bg-[#3a332d] text-[#d4b896] focus:ring-[#d4b896]" />
                <Hotel size={16} /> {t('vac.confirmHotel')}
              </label>
            </div>

            <div className="pt-4 flex justify-end gap-3 mt-4 border-t border-[#524a43]">
              <button onClick={() => setEditingReq(null)} className="px-4 py-2 text-[#a8a19b] hover:text-[#f4f0ea] transition-colors">{t('common.cancel')}</button>
              <button onClick={handleApprove} disabled={actionLoading === editingReq.id || !editDestination || !editStartDate || !editEndDate} className="bg-[#d4b896] hover:bg-[#c4a886] text-[#2a241f] px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 disabled:opacity-50">
                {actionLoading === editingReq.id ? <Loader2 className="animate-spin" size={16} /> : t('vac.approveAndSave')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

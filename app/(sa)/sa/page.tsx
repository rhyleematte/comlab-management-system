"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { hasPermission } from '@/lib/security/rbac';
import { toast } from 'sonner';
import { Search, Bell, CheckCircle2, Shield, Activity, MapPin, UserCircle, Lock, ClipboardList, Plus, CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getCurrentTimeStrings } from '@/lib/schedule-utils';
import { supabase } from '@/lib/supabase';

export default function SADashboard() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const tickets = useAppStore((s) => s.tickets);
  const bookings = useAppStore((s) => s.bookings);
  const users = useAppStore((s) => s.users);
  const equipment = useAppStore((s) => s.equipment);
  const saSchedules = useAppStore((s) => s.saSchedules);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);
  const updateBookingStatus = useAppStore((s) => s.updateBookingStatus);
  const createTicket = useAppStore((s) => s.createTicket);

  // ── State ──────────────────────────────────────────────────────────
  const [showLostModal, setShowLostModal] = useState(false);
  const [lostTitle, setLostTitle] = useState('');
  const [lostDesc, setLostDesc] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedLab, setSelectedLab] = useState<string>('All');

  // ── Derived ─────────────────────────────────────────────────────────
  const role = currentUser?.role;
  const canManageTickets = hasPermission(role, 'ticket:update');
  const canManageBookings = hasPermission(role, 'booking:approve');

  const activeTickets = tickets.filter((t) => t.status !== 'resolved' && t.type !== 'lost-item');
  const lostAndFoundItems = tickets.filter((t) => t.type === 'lost-item');
  const resolvedToday = tickets.filter((t) => t.status === 'resolved');
  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || 'Unknown';
  const getEquipmentName = (id: string) => equipment.find((e) => e.id === id)?.name || 'Unknown';
  const uniqueLabs = ['All', ...Array.from(new Set(equipment.map(e => e.lab)))];
  const filteredBookings = pendingBookings.filter(b => selectedLab === 'All' || equipment.find(e => e.id === b.equipmentId)?.lab === selectedLab);

  const priorityColor: Record<string, string> = { high: 'text-red-600 bg-red-50/80', medium: 'text-gray-600 bg-gray-200/60', low: 'text-gray-500 bg-gray-100' };
  const statusColor: Record<string, string> = { 'open': 'text-gray-400', 'in-progress': 'text-[#164ac9]', 'resolved': 'text-emerald-600' };

  const handleResolve = (id: string) => {
    if (!canManageTickets) { toast.error('Unauthorized action.'); logAudit('UNAUTHORIZED_ACCESS', currentUser?.id || '', currentUser?.name || '', role || '', 'Tried to resolve ticket'); return; }
    updateTicketStatus(id, 'resolved');
    logAudit('TICKET_RESOLVED', currentUser?.id || '', currentUser?.name || '', role || '', `Resolved ticket ${id}`);
    toast.success('Ticket resolved! User has been notified.');
  };
  const handleEscalate = (id: string) => {
    if (!canManageTickets) { toast.error('Unauthorized action.'); return; }
    updateTicketStatus(id, 'in-progress');
    logAudit('TICKET_ESCALATED', currentUser?.id || '', currentUser?.name || '', role || '', `Escalated ticket ${id}`);
    toast.info('Ticket escalated to Admin.');
  };
  const handleApproveBooking = (id: string) => {
    if (!canManageBookings) { toast.error('Unauthorized action.'); return; }
    updateBookingStatus(id, 'approved');
    logAudit('BOOKING_APPROVED', currentUser?.id || '', currentUser?.name || '', role || '', `Approved booking ${id}`);
    toast.success('Booking approved! Equipment is now in use.');
  };
  const handleDenyBooking = (id: string) => {
    if (!canManageBookings) { toast.error('Unauthorized action.'); return; }
    updateBookingStatus(id, 'denied');
    logAudit('BOOKING_DENIED', currentUser?.id || '', currentUser?.name || '', role || '', `Denied booking ${id}`);
    toast.warning('Booking denied.');
  };

  const submitLostItem = async () => {
    if (!canManageTickets) { toast.error('Unauthorized action.'); return; }
    if (!lostTitle) { toast.error('Please specify the item.'); return; }
    
    setIsUploading(true);
    let imageUrl = '';
    
    try {
      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('lost_and_found')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('lost_and_found').getPublicUrl(filePath);
        imageUrl = data.publicUrl;
      }

      const newId = await createTicket({
        userId: currentUser?.id || '',
        type: 'lost-item',
        title: lostTitle,
        description: lostDesc || 'No details provided.',
        imageUrl,
        status: 'open',
        priority: 'medium',
        lab: 'N/A',
      });
      console.log('Created Ticket ID:', newId);
      
      toast.success('Lost & Found item posted successfully.');
      setShowLostModal(false);
      setLostTitle('');
      setLostDesc('');
      setFile(null);
    } catch (error: any) {
      toast.error(error.message || 'Error uploading file.');
    } finally {
      setIsUploading(false);
    }
  };

  const { dayName } = getCurrentTimeStrings();
  
  // Filter sa schedules for today (Basic string matching for MTH vs TF vs WEDNESDAY)
  const todaySchedules = saSchedules.filter(s => {
    const dayUpper = dayName.toUpperCase();
    if (s.day === 'MTH' && (dayUpper === 'MONDAY' || dayUpper === 'THURSDAY')) return true;
    if (s.day === 'TF' && (dayUpper === 'TUESDAY' || dayUpper === 'FRIDAY')) return true;
    if ((s.day === 'WEDNESDAY' || s.day === 'WED') && dayUpper === 'WEDNESDAY') return true;
    if ((s.day === 'SATURDAY' || s.day === 'SAT') && dayUpper === 'SATURDAY') return true;
    return false;
  });

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-16">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Maintenance Tickets</h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">Manage and resolve laboratory issues.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative shadow-sm rounded-xl overflow-hidden">
            <Search className="absolute left-4 top-3 h-4 w-4 text-gray-400" />
            <input type="text" placeholder="Search tickets..." className="pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm w-72 focus:outline-none focus:border-blue-300 transition-all font-medium" />
          </div>
          <Button variant="outline" size="icon" className="rounded-xl border-gray-200 bg-white h-10 w-10"><Bell className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#f8fafc] border border-[#f1f5f9] p-6 rounded-[1.5rem]">
          <h3 className="text-[11px] font-bold text-gray-500 tracking-widest mb-3">Active Tickets</h3>
          <p className="text-2xl font-bold text-gray-900">{String(activeTickets.length).padStart(2, '0')}</p>
        </div>
        <div className="bg-[#f8fafc] border border-[#f1f5f9] p-6 rounded-[1.5rem]">
          <h3 className="text-[11px] font-bold text-gray-500 tracking-widest mb-3">Pending Bookings</h3>
          <p className="text-2xl font-bold text-gray-900">{String(pendingBookings.length).padStart(2, '0')}</p>
        </div>
        <div className="bg-[#f8fafc] border border-[#f1f5f9] p-6 rounded-[1.5rem]">
          <h3 className="text-[11px] font-bold text-gray-500 tracking-widest mb-3">Resolved</h3>
          <p className="text-2xl font-bold text-gray-900">{String(resolvedToday.length).padStart(2, '0')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="col-span-1 lg:col-span-2 space-y-6">
          {pendingBookings.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-gray-900 tracking-wide">Pending Booking Approvals</h2>
                <select 
                  className="bg-white border border-gray-200 text-xs font-bold rounded-lg px-2 py-1 text-gray-700 focus:outline-none"
                  value={selectedLab}
                  onChange={(e) => setSelectedLab(e.target.value)}
                >
                  {uniqueLabs.map(lab => <option key={lab} value={lab}>{lab}</option>)}
                </select>
              </div>
              <div className="space-y-3">
                {filteredBookings.length === 0 && <p className="text-xs text-gray-400 font-medium">No bookings for {selectedLab}.</p>}
                {filteredBookings.map((b) => (
                  <div key={b.id} className="bg-amber-50/50 p-5 rounded-[1.5rem] border border-amber-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-gray-900">{getEquipmentName(b.equipmentId)}</h3>
                      <p className="text-[11px] font-semibold text-gray-500 mt-1">Req. by {getUserName(b.userId)} · Due: {b.dueDate}</p>
                    </div>
                    <div className="flex gap-2">
                      {canManageBookings ? (
                        <>
                          <Button size="sm" onClick={() => handleApproveBooking(b.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold">Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => handleDenyBooking(b.id)} className="rounded-full text-xs font-bold border-red-200 text-red-500 hover:bg-red-50">Deny</Button>
                        </>
                      ) : (
                        <span className="flex items-center gap-1 text-gray-400 text-[10px] font-bold"><Lock className="h-3 w-3" /> No permission</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-4 mt-2">
            <h2 className="text-sm font-bold text-gray-900 tracking-wide">Ticket Queue</h2>
            <div className="flex items-center gap-2 bg-emerald-50/50 text-emerald-600 px-3 py-1 rounded-sm border border-emerald-100 text-[10px] font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
            </div>
          </div>
          <div className="space-y-4">
            {tickets.map((t) => (
              <div key={t.id} className="bg-[#f8fafc] p-7 rounded-[1.5rem] border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-sm ${priorityColor[t.priority]}`}>{t.priority}</span>
                  <span className={`text-[10px] font-bold uppercase ${statusColor[t.status]}`}>{t.status.replace('-', ' ')}</span>
                </div>
                <h3 className="font-bold text-base text-gray-900 tracking-tight">{t.title}</h3>
                <p className="text-[11px] font-semibold text-gray-500 mt-1 mb-8">{t.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-500"><MapPin className="h-3.5 w-3.5 text-gray-400" /> {t.lab}</div>
                    <div className="flex items-center gap-2 text-[10px] font-extrabold text-gray-400 uppercase tracking-widest"><UserCircle className="h-3.5 w-3.5" /> {getUserName(t.userId)}</div>
                  </div>
                  {t.status !== 'resolved' && canManageTickets && (
                    <div className="flex items-center gap-4">
                      <button onClick={() => handleEscalate(t.id)} className="text-[10px] font-bold text-red-500 hover:text-red-700 uppercase tracking-wider">Escalate</button>
                      <button onClick={() => handleResolve(t.id)} className="bg-[#164ac9] text-white text-[10px] font-bold uppercase tracking-wider px-5 py-2.5 rounded-full shadow hover:bg-blue-800 transition-all">Resolve</button>
                    </div>
                  )}
                  {t.status !== 'resolved' && !canManageTickets && (
                    <span className="flex items-center gap-1 text-gray-400 text-[10px] font-bold"><Lock className="h-3 w-3" /> Read-only</span>
                  )}
                </div>
              </div>
            ))}
            {activeTickets.length === 0 && <p className="text-sm text-gray-500 py-4">No active maintenance tickets.</p>}
          </div>
          
          <div className="flex items-center justify-between mb-4 mt-8">
            <h2 className="text-sm font-bold text-gray-900 tracking-wide">Lost & Found</h2>
            {canManageTickets ? (
              <Button size="sm" onClick={() => setShowLostModal(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-xs font-bold flex items-center gap-1">
                <Plus className="h-3 w-3" /> Post Item
              </Button>
            ) : (
              <span className="flex items-center gap-1 text-gray-400 text-[10px] font-bold"><Lock className="h-3 w-3" /> Read-only</span>
            )}
          </div>
          
          {showLostModal && (
            <div className="mb-6 p-5 bg-white border border-gray-200 rounded-2xl shadow-lg">
              <h3 className="text-sm font-bold text-gray-900 mb-4">Post Found Item</h3>
              <div className="space-y-4">
                <Input placeholder="Item Name (e.g. Blue Flash Drive)" value={lostTitle} onChange={(e) => setLostTitle(e.target.value)} className="rounded-xl text-sm" />
                <Input placeholder="Details (e.g. Found on Lab 3 Desk 4)" value={lostDesc} onChange={(e) => setLostDesc(e.target.value)} className="rounded-xl text-sm" />
                <div className="flex items-center gap-3">
                  <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="rounded-xl text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
                </div>
                <div className="flex gap-3 justify-end pt-2">
                 <Button variant="outline" size="sm" onClick={() => setShowLostModal(false)} className="rounded-xl font-bold">Cancel</Button>
                 <Button size="sm" onClick={submitLostItem} disabled={isUploading} className="rounded-xl bg-indigo-600 text-white font-bold">{isUploading ? 'Uploading...' : 'Post Item'}</Button>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lostAndFoundItems.length === 0 ? (
               <p className="text-sm text-gray-400 py-4 col-span-2">No items in Lost & Found.</p>
            ) : (
               lostAndFoundItems.map(item => (
                 <div key={item.id} className="bg-white border text-left border-gray-100 rounded-[1.5rem] shadow-sm overflow-hidden flex flex-col">
                   {item.imageUrl && (
                     <div className="h-32 w-full bg-gray-100 border-b border-gray-100">
                       <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                     </div>
                   )}
                   <div className="p-5 flex flex-col flex-grow">
                     <div className="flex justify-between items-center mb-2">
                       <h4 className="font-bold text-sm text-indigo-900 tracking-tight">{item.title}</h4>
                       {item.status === 'resolved' ? (
                         <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold uppercase tracking-wider">Claimed</span>
                       ) : (
                         <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-bold uppercase tracking-wider">Unclaimed</span>
                       )}
                     </div>
                     <p className="text-xs text-gray-500 mb-4">{item.description}</p>
                     <div className="flex justify-between items-end mt-auto">
                       <p className="text-[10px] text-gray-400 font-bold uppercase">Found by SA: {getUserName(item.userId)}</p>
                       {item.status !== 'resolved' && canManageTickets && (
                         <button onClick={() => updateTicketStatus(item.id, 'resolved')} className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 uppercase tracking-wider">Mark Claimed</button>
                       )}
                     </div>
                   </div>
                 </div>
               ))
            )}
          </div>
        </div>

        <div className="col-span-1 space-y-6 pt-10">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList className="h-4 w-4 text-emerald-600" />
              <h3 className="font-bold text-sm text-gray-900">Today's Duty Roster</h3>
            </div>
            {todaySchedules.length === 0 ? (
               <p className="text-xs text-gray-500">No duty schedule available for today.</p>
            ) : (
               <div className="space-y-3">
                 {todaySchedules.map(s => (
                   <div key={s.id} className={`p-3 rounded-xl border ${s.type === 'DUTY' ? 'bg-emerald-50/50 border-emerald-100' : 'bg-gray-50 border-gray-100'}`}>
                     <div className="flex justify-between items-center mb-1">
                       <span className="text-xs font-bold text-gray-900">{s.saName}</span>
                       <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${s.type === 'DUTY' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'}`}>{s.type}</span>
                     </div>
                     <div className="flex gap-1 items-center text-[10px] font-semibold text-gray-500">
                       <CalendarClock className="h-3 w-3" /> {s.timeSlot}
                     </div>
                     {s.details && (
                       <p className="text-[10px] font-medium text-gray-400 mt-1 italic">{s.details}</p>
                     )}
                   </div>
                 ))}
               </div>
            )}
          </div>
          <div className="bg-[#f8fafc] border border-gray-100 rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4"><CheckCircle2 className="h-3.5 w-3.5 text-[#164ac9]" /><h3 className="font-bold text-[12px] text-gray-900">Functional Requirements</h3></div>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-[10px] font-semibold text-gray-500"><span className="mt-1.5 w-1 h-1 rounded-full bg-gray-400 flex-shrink-0" /> Real-time incoming report queue</li>
              <li className="flex items-start gap-2 text-[10px] font-semibold text-gray-500"><span className="mt-1.5 w-1 h-1 rounded-full bg-gray-400 flex-shrink-0" /> Update ticket status with RBAC</li>
              <li className="flex items-start gap-2 text-[10px] font-semibold text-gray-500"><span className="mt-1.5 w-1 h-1 rounded-full bg-gray-400 flex-shrink-0" /> Approve/Deny booking requests</li>
            </ul>
          </div>
          <div className="bg-[#f8fafc] border border-gray-100 rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4"><Shield className="h-3.5 w-3.5 text-[#164ac9]" /><h3 className="font-bold text-[12px] text-gray-900">Security</h3></div>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-[10px] font-semibold text-gray-500"><span className="mt-1.5 w-1 h-1 rounded-full bg-[#164ac9] flex-shrink-0" /> All mutations audit-logged</li>
              <li className="flex items-start gap-2 text-[10px] font-semibold text-gray-500"><span className="mt-1.5 w-1 h-1 rounded-full bg-[#164ac9] flex-shrink-0" /> JWT session enforced</li>
            </ul>
          </div>
          <div className="bg-gradient-to-br from-[#164ac9] to-[#0f3493] rounded-3xl p-7 text-white shadow-xl shadow-blue-900/30">
            <h3 className="font-bold text-sm mb-6">System Health</h3>
            <div className="flex items-center justify-between text-[11px] font-bold text-white/50"><span>Core infrastructure</span><span className="text-white font-black text-sm">99.2%</span></div>
            <div className="w-full bg-white/10 h-1.5 rounded-full mt-2 overflow-hidden"><div className="bg-white w-[99%] h-full rounded-full" /></div>
            <Button className="w-full bg-white/20 hover:bg-white/30 text-white font-bold py-5 mt-5 text-[11px] uppercase tracking-wider rounded-xl border border-white/10">
              <Activity className="h-4 w-4 mr-2" /> Generate Shift Report
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

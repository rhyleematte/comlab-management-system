"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { hasPermission } from '@/lib/security/rbac';
import { toast } from 'sonner';
import {
  CheckCircle2, XCircle, Package, Calendar, Building2,
  Clock, BookOpen, User, Layers, ShieldCheck, GraduationCap,
  AlertCircle, Hash, ChevronDown, ChevronUp, RefreshCw, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Booking } from '@/lib/types';

const STATUS_BADGE: Record<string, string> = {
  pending: 'text-amber-700 bg-amber-50 border-amber-200',
  approved: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  completed: 'text-blue-700 bg-blue-50 border-blue-200',
  denied: 'text-red-700 bg-red-50 border-red-200',
};

const ROLE_BADGE: Record<string, string> = {
  student: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  teacher: 'text-violet-700 bg-violet-50 border-violet-200',
};

function EquipmentBookingCard({ b, eqName, getUserName, canApprove, onApprove, onDeny, onReturn }: {
  b: Booking;
  eqName: string;
  getUserName: (id: string) => string;
  canApprove: boolean;
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
  onReturn: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const borrowerRole = b.borrowerRole || 'student';

  return (
    <div className={`bg-white rounded-2xl border shadow-sm transition-all duration-200 ${b.status === 'pending' ? 'border-amber-200 shadow-amber-50' : 'border-gray-100'}`}>
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1">
            <div className={`p-3 rounded-xl flex-shrink-0 ${borrowerRole === 'teacher' ? 'bg-violet-50' : 'bg-blue-50'}`}>
              {borrowerRole === 'teacher'
                ? <GraduationCap className="h-5 w-5 text-violet-600" />
                : <User className="h-5 w-5 text-blue-600" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="font-bold text-sm text-gray-900">{eqName}</h3>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border ${STATUS_BADGE[b.status]}`}>{b.status}</span>
                {(b.quantity ?? 1) > 1 && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-gray-100 border border-gray-200 text-gray-600">
                    ×{b.quantity} units
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${ROLE_BADGE[borrowerRole]}`}>
                  {borrowerRole === 'teacher' ? <GraduationCap className="h-3 w-3" /> : <User className="h-3 w-3" />}
                  {borrowerRole}
                </span>
                <span className="text-xs font-bold text-gray-800">{b.borrowerName || getUserName(b.userId)}</span>
                {b.borrowerSchoolId && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-gray-500 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">
                    <Hash className="h-3 w-3" /> {b.borrowerSchoolId}
                  </span>
                )}
                {b.section && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                    Section: {b.section}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 mt-1.5">
                <Calendar className="h-3 w-3 text-gray-400" />
                <span className="text-[10px] text-gray-400 font-medium">Due: {b.dueDate} · Requested: {b.createdAt}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 items-end flex-shrink-0">
            {b.status === 'pending' && canApprove && (
              <>
                <Button size="sm" onClick={() => onApprove(b.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold h-8 px-3">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => onDeny(b.id)} className="rounded-full text-xs font-bold text-red-500 border-red-200 hover:bg-red-50 h-8 px-3">
                  <XCircle className="h-3 w-3 mr-1" /> Deny
                </Button>
              </>
            )}
            {b.status === 'approved' && canApprove && (
              <Button size="sm" variant="outline" onClick={() => onReturn(b.id)} className="rounded-full text-xs font-bold text-blue-600 border-blue-200 hover:bg-blue-50 h-8 px-3">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Mark Returned
              </Button>
            )}
            <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-gray-600 font-bold mt-1">
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {expanded ? 'Hide details' : 'Show details'}
            </button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
            {b.labName && (
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Lab Room</p>
                <p className="text-xs font-bold text-gray-800 flex items-center gap-1"><Building2 className="h-3 w-3 text-gray-400" />{b.labName}</p>
              </div>
            )}
            {b.teacherName && (
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Instructor</p>
                <p className="text-xs font-bold text-gray-800 flex items-center gap-1"><GraduationCap className="h-3 w-3 text-gray-400" />{b.teacherName}</p>
              </div>
            )}
            {b.subjectName && (
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Subject</p>
                <p className="text-xs font-bold text-gray-800 flex items-center gap-1"><BookOpen className="h-3 w-3 text-gray-400" />{b.subjectName}</p>
              </div>
            )}
            {b.section && (
              <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                <p className="text-[9px] font-bold text-blue-500 uppercase tracking-widest mb-1">Section (verify vs ID)</p>
                <p className="text-xs font-bold text-blue-800 flex items-center gap-1"><Layers className="h-3 w-3 text-blue-400" />{b.section}</p>
              </div>
            )}
            {b.timeSlot && (
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Time Slot</p>
                <p className="text-xs font-bold text-gray-800 flex items-center gap-1"><Clock className="h-3 w-3 text-gray-400" />{b.timeSlot}</p>
              </div>
            )}
            <div className={`col-span-2 rounded-xl p-3 border flex items-center gap-2 ${b.classValidated ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
              {b.classValidated
                ? <><ShieldCheck className="h-4 w-4 text-emerald-600 flex-shrink-0" /><p className="text-xs font-bold text-emerald-700">Schedule matched — class verified in system{b.section ? ` · Section ${b.section}` : ''}. Verify Student ID card matches.</p></>
                : <><AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" /><p className="text-xs font-bold text-red-600">Class not found in schedule — verify manually with Student ID card.</p></>
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BookingRequests() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const bookings = useAppStore((s) => s.bookings);
  const equipment = useAppStore((s) => s.equipment);
  const users = useAppStore((s) => s.users);
  const labBookings = useAppStore((s) => s.labBookings);
  const updateBookingStatus = useAppStore((s) => s.updateBookingStatus);
  const updateLabBookingStatus = useAppStore((s) => s.updateLabBookingStatus);
  const fetchBookings = useAppStore((s) => s.fetchBookings);
  const fetchLabBookings = useAppStore((s) => s.fetchLabBookings);

  const role = currentUser?.role;
  const canApprove = hasPermission(role, 'booking:approve');

  const [activeTab, setActiveTab] = useState<'equipment' | 'rooms'>('equipment');
  const [eqFilter, setEqFilter] = useState<'pending' | 'approved' | 'completed' | 'all'>('pending');
  const [roomFilter, setRoomFilter] = useState<'pending' | 'approved' | 'denied' | 'all'>('pending');
  const [roomSearch, setRoomSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // ── Auto-fetch on mount so SA always sees latest ──
  useEffect(() => {
    fetchBookings();
    fetchLabBookings();
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchBookings(), fetchLabBookings()]);
      toast.success('Bookings refreshed!');
    } finally {
      setRefreshing(false);
    }
  }, [fetchBookings, fetchLabBookings]);

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || 'Unknown';
  // Resolve equipment name: prefer inventory lookup, fall back to the name stored at booking time
  const getEqName = (b: Booking) =>
    equipment.find((e) => e.id === b.equipmentId)?.name || b.equipmentName || 'Unknown Equipment';

  const pendingEq = bookings.filter((b) => b.status === 'pending');
  const approvedEq = bookings.filter((b) => b.status === 'approved');
  const historyEq = bookings.filter((b) => b.status === 'completed' || b.status === 'denied');

  const filteredEq =
    eqFilter === 'pending' ? pendingEq :
    eqFilter === 'approved' ? approvedEq :
    eqFilter === 'completed' ? historyEq : bookings;

  const pendingRooms = labBookings.filter((b) => b.status === 'pending');
  const approvedRooms = labBookings.filter((b) => b.status === 'approved');
  const historyRooms = labBookings.filter((b) => b.status === 'denied');

  // Lab room bookings — filtered by status + search
  const filteredRooms = labBookings
    .filter((b) => roomFilter === 'all' || b.status === roomFilter)
    .filter((b) => {
      const q = roomSearch.toLowerCase();
      return !q ||
        b.labName.toLowerCase().includes(q) ||
        b.userName.toLowerCase().includes(q) ||
        b.courseName.toLowerCase().includes(q) ||
        b.programCode.toLowerCase().includes(q) ||
        (b.purpose || '').toLowerCase().includes(q);
    });


  const handleApproveEq = async (id: string) => {
    if (!canApprove) return;
    await updateBookingStatus(id, 'approved');
    logAudit('BOOKING_APPROVED', currentUser?.id || '', currentUser?.name || '', role || '', `Approved booking ${id}`);
    toast.success('Equipment booking approved!');
  };
  const handleDenyEq = async (id: string) => {
    if (!canApprove) return;
    await updateBookingStatus(id, 'denied');
    logAudit('BOOKING_DENIED', currentUser?.id || '', currentUser?.name || '', role || '', `Denied booking ${id}`);
    toast.error('Equipment booking denied.');
  };
  const handleReturnEq = async (id: string) => {
    if (!canApprove) return;
    await updateBookingStatus(id, 'completed');
    logAudit('BOOKING_COMPLETED', currentUser?.id || '', currentUser?.name || '', role || '', `Marked ${id} as returned`);
    toast.success('Item marked as returned.');
  };
  const handleApproveRoom = async (id: string, studentName: string) => {
    if (!canApprove) return;
    await updateLabBookingStatus(id, 'approved');
    toast.success(`Room booking approved for ${studentName}!`);
  };
  const handleDenyRoom = async (id: string, studentName: string) => {
    if (!canApprove) return;
    await updateLabBookingStatus(id, 'denied');
    toast.error('Room booking denied.');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Booking Requests</h1>
          <p className="text-sm text-gray-500 mt-1">Manage equipment borrowing and lab room reservations.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          className="h-9 rounded-xl border-gray-200 font-bold text-xs gap-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {/* Main Tab */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        <button onClick={() => setActiveTab('equipment')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-colors ${activeTab === 'equipment' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          <Package className="h-4 w-4" /> Equipment
          {pendingEq.length > 0 && <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingEq.length}</span>}
        </button>
        <button onClick={() => setActiveTab('rooms')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-colors ${activeTab === 'rooms' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          <Building2 className="h-4 w-4" /> Lab Room Bookings
          {pendingRooms.length > 0 && <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingRooms.length}</span>}
        </button>
      </div>

      {/* ── EQUIPMENT BOOKINGS ── */}
      {activeTab === 'equipment' && (
        <div className="space-y-6">
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100"><p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Pending</p><p className="text-2xl font-bold text-amber-600 mt-1">{pendingEq.length}</p></div>
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100"><p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Active</p><p className="text-2xl font-bold text-emerald-600 mt-1">{approvedEq.length}</p></div>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100"><p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Returned</p><p className="text-2xl font-bold text-blue-600 mt-1">{historyEq.filter(b => b.status === 'completed').length}</p></div>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100"><p className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Denied</p><p className="text-2xl font-bold text-red-600 mt-1">{historyEq.filter(b => b.status === 'denied').length}</p></div>
          </div>

          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            {(['pending', 'approved', 'completed', 'all'] as const).map((f) => (
              <button key={f} onClick={() => setEqFilter(f)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors capitalize ${eqFilter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {f === 'all' ? 'All' : f === 'completed' ? 'History' : f}
                {f === 'pending' && pendingEq.length > 0 && <span className="ml-1.5 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{pendingEq.length}</span>}
              </button>
            ))}
          </div>

          {filteredEq.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
              <Package className="h-10 w-10 text-gray-200 mx-auto mb-3" />
              <p className="text-sm font-bold text-gray-400">No {eqFilter !== 'all' ? eqFilter : ''} equipment bookings.</p>
              <button onClick={handleRefresh} className="mt-3 text-xs text-blue-500 font-bold hover:underline">Refresh to check for new requests →</button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEq.map((b) => (
                <EquipmentBookingCard
                  key={b.id} b={b} eqName={getEqName(b)} getUserName={getUserName}
                  canApprove={canApprove} onApprove={handleApproveEq} onDeny={handleDenyEq} onReturn={handleReturnEq}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── LAB ROOM BOOKINGS ── */}
      {activeTab === 'rooms' && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100"><p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Pending</p><p className="text-2xl font-bold text-amber-600 mt-1">{pendingRooms.length}</p></div>
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100"><p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Approved</p><p className="text-2xl font-bold text-emerald-600 mt-1">{approvedRooms.length}</p></div>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100"><p className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Denied</p><p className="text-2xl font-bold text-red-600 mt-1">{historyRooms.length}</p></div>
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total</p><p className="text-2xl font-bold text-gray-700 mt-1">{labBookings.length}</p></div>
          </div>

          {/* Filter bar + Search */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Status filter pills */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
              {(['pending', 'approved', 'denied', 'all'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setRoomFilter(f)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors capitalize ${
                    roomFilter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {f === 'all' ? 'All Bookings' : f}
                  {f === 'pending' && pendingRooms.length > 0 && (
                    <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{pendingRooms.length}</span>
                  )}
                  {f === 'approved' && approvedRooms.length > 0 && (
                    <span className="bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{approvedRooms.length}</span>
                  )}
                  {f === 'denied' && historyRooms.length > 0 && (
                    <span className="bg-gray-400 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{historyRooms.length}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Search box */}
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by student, lab, course…"
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
                className="w-full pl-9 pr-4 h-9 rounded-xl border border-gray-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
              {roomSearch && (
                <button onClick={() => setRoomSearch('')} className="absolute right-3 top-2.5 text-gray-300 hover:text-gray-500">
                  <XCircle className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Result count */}
            {(roomSearch || roomFilter !== 'all') && (
              <span className="text-[11px] text-gray-400 font-bold">
                {filteredRooms.length} result{filteredRooms.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Cards */}
          {filteredRooms.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
              <Building2 className="h-10 w-10 text-gray-200 mx-auto mb-3" />
              <p className="text-sm font-bold text-gray-400">
                {roomSearch ? `No results for "${roomSearch}"` : `No ${roomFilter !== 'all' ? roomFilter : ''} lab room bookings.`}
              </p>
              {roomSearch && (
                <button onClick={() => setRoomSearch('')} className="mt-2 text-xs text-blue-500 font-bold hover:underline">Clear search</button>
              )}
              <button onClick={handleRefresh} className="block mx-auto mt-2 text-xs text-blue-500 font-bold hover:underline">Refresh to check for new requests →</button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRooms.map((b) => (
                <div key={b.id} className={`bg-white p-5 rounded-2xl border shadow-sm hover:shadow-md transition-all ${b.status === 'pending' ? 'border-amber-200 shadow-amber-50' : 'border-gray-100'}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-5 w-5 text-[#164ac9]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-sm text-gray-900">{b.labName}</h3>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border ${STATUS_BADGE[b.status]}`}>{b.status}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <User className="h-3 w-3 text-gray-400" />
                          <p className="text-xs text-gray-700 font-bold">{b.userName}</p>
                          <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded-full ml-1">{b.programCode}</span>
                        </div>
                        <p className="text-xs text-gray-500 mb-1"><Layers className="h-3 w-3 inline mr-1 text-gray-400" />{b.courseName}</p>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold"><Calendar className="h-3 w-3" />{new Date(b.bookingDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold"><Clock className="h-3 w-3" />{b.timeStart} – {b.timeEnd}</span>
                        </div>
                        {b.purpose && <p className="text-[10px] text-gray-400 mt-1">Purpose: {b.purpose}</p>}
                      </div>
                    </div>
                    {b.status === 'pending' && (
                      <div className="flex gap-2 flex-shrink-0">
                        <Button size="sm" onClick={() => handleApproveRoom(b.id, b.userName)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDenyRoom(b.id, b.userName)} className="rounded-full text-xs font-bold text-red-500 border-red-200 hover:bg-red-50">
                          <XCircle className="h-3 w-3 mr-1" /> Deny
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

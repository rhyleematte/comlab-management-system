"use client";

import React, { useState, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { hasPermission } from '@/lib/security/rbac';
import { toast } from 'sonner';
import { Search, AlertTriangle, ArrowUpRight, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function TicketQueue() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const tickets = useAppStore((s) => s.tickets);
  const users = useAppStore((s) => s.users);
  const bookings = useAppStore((s) => s.bookings);
  const equipment = useAppStore((s) => s.equipment);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);
  const updateBookingStatus = useAppStore((s) => s.updateBookingStatus);
  const fetchTickets = useAppStore((s) => s.fetchTickets);
  const fetchBookings = useAppStore((s) => s.fetchBookings);
  const role = currentUser?.role;
  const saAssignments = useAppStore((s) => s.saAssignments);
  const canUpdateTicket = hasPermission(role, 'ticket:update');
  const canApproveBooking = hasPermission(role, 'booking:approve');

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || 'Unknown';
  const getEqName = (id: string) => equipment.find((e) => e.id === id)?.name || 'Unknown';

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const filteredTickets = tickets.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()) || t.lab.toLowerCase().includes(search.toLowerCase()));

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchTickets(), fetchBookings()]);
      toast.success('Queue refreshed!');
    } finally {
      setRefreshing(false);
    }
  }, [fetchTickets, fetchBookings]);

  const handleResolve = (id: string, title: string) => {
    if (!canUpdateTicket) { toast.error('Unauthorized.'); return; }
    updateTicketStatus(id, 'resolved');
    logAudit('TICKET_RESOLVED', currentUser?.id || '', currentUser?.name || '', role || '', `Resolved: ${title}`);
    toast.success(`"${title}" resolved!`);
  };

  const handleEscalate = (id: string, title: string) => {
    if (!canUpdateTicket) { toast.error('Unauthorized.'); return; }
    updateTicketStatus(id, 'in-progress');
    logAudit('TICKET_ESCALATED', currentUser?.id || '', currentUser?.name || '', role || '', `Escalated: ${title}`);
    toast.info(`"${title}" escalated.`);
  };

  const handleApprove = (id: string) => {
    if (!canApproveBooking) { toast.error('Unauthorized.'); return; }
    updateBookingStatus(id, 'approved');
    logAudit('BOOKING_APPROVED', currentUser?.id || '', currentUser?.name || '', role || '', `Approved booking ${id}`);
    toast.success('Booking approved!');
  };

  const handleDeny = (id: string) => {
    if (!canApproveBooking) { toast.error('Unauthorized.'); return; }
    updateBookingStatus(id, 'denied');
    logAudit('BOOKING_DENIED', currentUser?.id || '', currentUser?.name || '', role || '', `Denied booking ${id}`);
    toast.error('Booking denied.');
  };

  const PRIORITY_COLORS: Record<string, string> = {
    high: 'text-red-600 bg-red-50 border border-red-100',
    medium: 'text-gray-600 bg-gray-100 border border-gray-200',
    low: 'text-gray-500 bg-gray-50 border border-gray-100',
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ticket Queue</h1>
          <p className="text-sm text-gray-500 mt-1">Manage open tickets and pending booking approvals.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-56">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input placeholder="Search tickets…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11 rounded-xl" />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-11 rounded-xl border-gray-200 font-bold text-xs gap-2 px-4"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Active Tickets</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{tickets.filter((t) => t.status !== 'resolved').length}</p>
        </div>
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
          <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Pending Bookings</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{pendingBookings.length}</p>
        </div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
          <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Resolved</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{tickets.filter((t) => t.status === 'resolved').length}</p>
        </div>
      </div>

      {/* Pending Bookings quick panel */}
      {pendingBookings.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            <h2 className="text-sm font-bold text-gray-900">Pending Booking Approvals</h2>
            <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-200">{pendingBookings.length} waiting</span>
          </div>
          <div className="space-y-3">
            {pendingBookings.map((b) => (
              <div key={b.id} className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm shadow-amber-50 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-gray-900">{getEqName(b.equipmentId)}</h3>
                  <p className="text-[10px] text-gray-500 font-semibold mt-0.5">
                    {b.borrowerName || getUserName(b.userId)}
                    {b.borrowerSchoolId && <span className="ml-2 font-bold text-blue-600">#{b.borrowerSchoolId}</span>}
                    {b.section && <span className="ml-2 font-bold text-indigo-600">§ {b.section}</span>}
                    {b.quantity && b.quantity > 1 && <span className="ml-2">× {b.quantity} units</span>}
                    {' · '}{b.subjectName && `${b.subjectName} · `}Due: {b.dueDate}
                  </p>
                  {b.classValidated && (
                    <p className="text-[10px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Schedule verified
                    </p>
                  )}
                </div>
                {canApproveBooking ? (
                  <div className="flex gap-2 flex-shrink-0">
                    <Button size="sm" onClick={() => handleApprove(b.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold">Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => handleDeny(b.id)} className="rounded-full text-xs font-bold text-red-500 border-red-200 hover:bg-red-50">Deny</Button>
                  </div>
                ) : <Lock className="h-4 w-4 text-gray-300 flex-shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ticket Queue */}
      <div>
        <h2 className="text-sm font-bold text-gray-900 mb-4">Ticket Queue</h2>
        <div className="space-y-3">
          {filteredTickets.filter((t) => t.status !== 'resolved').length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
              <CheckCircle2 className="h-8 w-8 text-emerald-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-gray-400">All clear — no open tickets.</p>
              <button onClick={handleRefresh} className="mt-2 text-xs text-blue-500 font-bold hover:underline">Refresh to check for new tickets →</button>
            </div>
          ) : filteredTickets.filter((t) => t.status !== 'resolved').map((t) => (
            <div key={t.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-widest ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span>
                <span className={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${t.status === 'open' ? 'text-amber-700 bg-amber-50 border border-amber-100' : 'text-blue-700 bg-blue-50 border border-blue-100'}`}>{t.status}</span>
              </div>
              <h3 className="font-bold text-sm text-gray-900">{t.title}</h3>
              <p className="text-xs text-gray-500 mt-1">{t.description}</p>
              <p className="text-[10px] text-gray-400 mt-2">{t.lab} · {getUserName(t.userId)} · {t.createdAt}</p>
              {canUpdateTicket ? (
                <div className="flex gap-2 mt-4">
                  {t.status === 'open' && (
                    <Button size="sm" variant="outline" onClick={() => handleEscalate(t.id, t.title)} className="rounded-full text-xs font-bold text-amber-600 border-amber-200 hover:bg-amber-50">
                      <ArrowUpRight className="h-3 w-3 mr-1" /> Escalate
                    </Button>
                  )}
                  <Button size="sm" onClick={() => handleResolve(t.id, t.title)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Resolve
                  </Button>
                </div>
              ) : <div className="mt-4 text-[10px] text-gray-400 font-bold flex items-center gap-1"><Lock className="h-3 w-3" /> Read-only</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

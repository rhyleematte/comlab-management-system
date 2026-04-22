"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { toast } from 'sonner';
import {
  Building2, Calendar, Clock, CheckCircle2, XCircle, Plus, Send,
  BookOpen, User, Info, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const STATUS_BADGE: Record<string, string> = {
  pending: 'text-amber-700 bg-amber-50 border-amber-200',
  approved: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  denied: 'text-red-700 bg-red-50 border-red-200',
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  pending: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
  approved: <CheckCircle2 className="h-3.5 w-3.5" />,
  denied: <XCircle className="h-3.5 w-3.5" />,
};

export default function TeacherLabBooking() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const labs = useAppStore((s) => s.labs);
  const schedules = useAppStore((s) => s.schedules);
  const labBookings = useAppStore((s) => s.labBookings);
  const createLabBooking = useAppStore((s) => s.createLabBooking);

  const userId = currentUser?.id || '';
  const userName = currentUser?.name || '';

  // My own lab bookings
  const myLabBookings = labBookings.filter((b) => b.userId === userId);

  // Form visibility
  const [showForm, setShowForm] = useState(false);

  // Form fields
  const [labId, setLabId] = useState<number>(labs[0]?.id ? parseInt(labs[0].id) : 1);
  const [labName, setLabName] = useState(labs[0]?.name || '');
  const [bookingDate, setBookingDate] = useState('');
  const [timeStart, setTimeStart] = useState('');
  const [timeEnd, setTimeEnd] = useState('');
  const [purpose, setPurpose] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // My schedules in the selected lab
  const myLabSchedules = schedules.filter((s) => s.teacherId === userId && s.lab === labName);

  const handleLabChange = (name: string, id: number) => {
    setLabName(name);
    setLabId(id);
    setSelectedScheduleId('');
    setTimeStart('');
    setTimeEnd('');
  };

  const handleScheduleSelect = (schedId: string) => {
    setSelectedScheduleId(schedId);
    if (schedId) {
      const s = schedules.find((x) => x.id === schedId);
      if (s) {
        // Parse time like "07:30 AM - 09:00 AM"
        const parts = s.time.split(' - ');
        setTimeStart(parts[0]?.trim() || '');
        setTimeEnd(parts[1]?.trim() || '');
        setPurpose(`${s.subject} ${s.section ? `(${s.section})` : ''} class`);
      }
    }
  };

  const handleSubmit = async () => {
    if (!labName || !bookingDate || !timeStart || !timeEnd) {
      toast.error('Please fill in all required fields.'); return;
    }
    if (!purpose.trim()) {
      toast.error('Please enter a purpose.'); return;
    }
    setSubmitting(true);
    try {
      await createLabBooking({
        userId,
        userName,
        programCode: 'TEACHER',
        courseName: purpose,
        labId,
        labName,
        purpose,
        bookingDate,
        timeStart,
        timeEnd,
        status: 'pending',
      });
      logAudit('LAB_BOOKING_CREATED', userId, userName, 'teacher', `Lab booking: ${labName} on ${bookingDate}`);
      toast.success(`Lab booking submitted for ${labName} on ${bookingDate}!`);
      setShowForm(false);
      setBookingDate(''); setTimeStart(''); setTimeEnd(''); setPurpose(''); setSelectedScheduleId('');
    } catch {
      toast.error('Failed to submit booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Book a Lab Room</h1>
          <p className="text-sm text-gray-500 mt-1">Request a lab room for your class or session. SA will approve or deny.</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="bg-[#164ac9] hover:bg-blue-800 text-white rounded-xl font-bold gap-2 px-5 h-10">
          <Plus className="h-4 w-4" /> New Booking
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total</p><p className="text-2xl font-bold text-gray-900 mt-1">{myLabBookings.length}</p></div>
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100"><p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Pending</p><p className="text-2xl font-bold text-amber-600 mt-1">{myLabBookings.filter(b => b.status === 'pending').length}</p></div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100"><p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Approved</p><p className="text-2xl font-bold text-emerald-600 mt-1">{myLabBookings.filter(b => b.status === 'approved').length}</p></div>
      </div>

      {/* Booking Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6 space-y-5 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-[#164ac9] rounded-xl flex items-center justify-center"><Building2 className="h-4 w-4 text-white" /></div>
            <div>
              <h2 className="font-bold text-sm text-gray-900">New Lab Room Booking</h2>
              <p className="text-[10px] text-gray-400">Fill in the details below — SA must approve before use.</p>
            </div>
          </div>

          {/* Teacher info (read-only) */}
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
            <User className="h-4 w-4 text-blue-500" />
            <div>
              <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Booked by</p>
              <p className="text-sm font-bold text-blue-900">{userName}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Lab Room */}
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Lab Room <span className="text-red-400">*</span></label>
              <select value={labName} onChange={(e) => {
                const selected = labs.find(l => l.name === e.target.value);
                handleLabChange(e.target.value, selected ? parseInt(selected.id) : 1);
              }} className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm bg-white">
                {labs.map((l) => <option key={l.id} value={l.name}>{l.name} — {l.location}</option>)}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Date <span className="text-red-400">*</span></label>
              <input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm" />
            </div>

            {/* Link to class schedule (optional helper) */}
            {myLabSchedules.length > 0 && (
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Quick-fill from my schedule <span className="text-gray-400">(optional)</span></label>
                <select value={selectedScheduleId} onChange={(e) => handleScheduleSelect(e.target.value)}
                  className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm bg-white">
                  <option value="">— Select a class to auto-fill times —</option>
                  {myLabSchedules.map((s) => (
                    <option key={s.id} value={s.id}>{s.subject}{s.section ? ` (${s.section})` : ''} · {s.time}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Time Start */}
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Time Start <span className="text-red-400">*</span></label>
              <input type="text" placeholder="e.g. 07:30 AM" value={timeStart} onChange={(e) => setTimeStart(e.target.value)}
                className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm" />
            </div>

            {/* Time End */}
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Time End <span className="text-red-400">*</span></label>
              <input type="text" placeholder="e.g. 09:00 AM" value={timeEnd} onChange={(e) => setTimeEnd(e.target.value)}
                className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm" />
            </div>

            {/* Purpose */}
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Purpose / Subject <span className="text-red-400">*</span></label>
              <input type="text" placeholder="e.g. IT 250 Lab Session, IT-21" value={purpose} onChange={(e) => setPurpose(e.target.value)}
                className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm" />
            </div>
          </div>

          {/* Info notice */}
          <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
            <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-blue-700">After submitting, the SA on duty will approve or deny your request. You will receive a notification when the status changes.</p>
          </div>

          <div className="flex gap-3">
            <Button onClick={handleSubmit} disabled={submitting} className="bg-[#164ac9] hover:bg-blue-800 font-bold rounded-xl flex-1 h-10 gap-2">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? 'Submitting…' : 'Submit Booking Request'}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl h-10 px-5">Cancel</Button>
          </div>
        </div>
      )}

      {/* My Lab Bookings */}
      <div>
        <h2 className="text-sm font-bold text-gray-900 tracking-wide mb-4">My Lab Room Requests</h2>
        {myLabBookings.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
            <Building2 className="h-8 w-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-400">No lab room bookings yet.</p>
            <Button size="sm" onClick={() => setShowForm(true)} className="mt-4 bg-[#164ac9] hover:bg-blue-800 rounded-xl text-xs font-bold gap-1.5">
              <Plus className="h-3 w-3" /> Book a Lab
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {[...myLabBookings].reverse().map((b) => (
              <div key={b.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-5 w-5 text-[#164ac9]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-gray-900">{b.labName}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">{b.courseName}</p>
                      </div>
                      <span className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[b.status]}`}>
                        {STATUS_ICON[b.status]} {b.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-2.5">
                      <span className="flex items-center gap-1 text-[10px] font-bold text-gray-500">
                        <Calendar className="h-3 w-3" />
                        {new Date(b.bookingDate).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-gray-500">
                        <Clock className="h-3 w-3" />{b.timeStart} – {b.timeEnd}
                      </span>
                    </div>
                    {b.purpose && (
                      <p className="text-[10px] text-gray-400 mt-1.5">
                        <BookOpen className="h-3 w-3 inline mr-1" />{b.purpose}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

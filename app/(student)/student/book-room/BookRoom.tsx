"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { sanitizeInput, containsScriptInjection } from '@/lib/security/sanitize';
import { toast } from 'sonner';
import {
  Building2, CalendarDays, Clock, CheckCircle2, XCircle,
  Loader2, Plus, X, Info, Send, BookOpen
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const TIME_SLOTS = [
  '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM',
  '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM',
  '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM',
];

const STATUS_CONFIG = {
  pending:  { color: 'text-amber-600 bg-amber-50 border-amber-100',  icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,   label: 'Pending SA Approval' },
  approved: { color: 'text-emerald-600 bg-emerald-50 border-emerald-100', icon: <CheckCircle2 className="h-3.5 w-3.5" />, label: 'Approved' },
  denied:   { color: 'text-red-600 bg-red-50 border-red-100',        icon: <XCircle className="h-3.5 w-3.5" />,          label: 'Denied' },
};

export default function BookRoom() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const programs = useAppStore((s) => s.programs);
  const labs = useAppStore((s) => s.labs);
  const labBookings = useAppStore((s) => s.labBookings);
  const createLabBooking = useAppStore((s) => s.createLabBooking);

  const userId = currentUser?.id || '';
  const myBookings = labBookings.filter((b) => b.userId === userId);

  const [showForm, setShowForm] = useState(false);
  const [program, setProgram] = useState('');
  const [course, setCourse] = useState('');
  const [labId, setLabId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [date, setDate] = useState('');
  const [timeStart, setTimeStart] = useState('');
  const [timeEnd, setTimeEnd] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async () => {
    if (!program || !course.trim() || !labId || !date || !timeStart || !timeEnd) {
      toast.error('Please fill in all required fields.'); return;
    }
    if (containsScriptInjection(course) || containsScriptInjection(purpose)) {
      toast.error('Invalid input detected.'); return;
    }
    if (timeStart >= timeEnd) {
      toast.error('End time must be after start time.'); return;
    }

    const selectedLab = labs.find((l) => l.id === labId);
    setIsSubmitting(true);
    try {
      await createLabBooking({
        userId,
        userName: currentUser?.name || 'Student',
        programCode: program,
        courseName: sanitizeInput(course),
        labId: parseInt(labId),
        labName: selectedLab?.name || `Lab ${labId}`,
        purpose: sanitizeInput(purpose) || 'Academic use',
        bookingDate: date,
        timeStart,
        timeEnd,
        status: 'pending',
      });
      logAudit('LAB_BOOKING_CREATED', userId, currentUser?.name || '', currentUser?.role || '', `Booked ${selectedLab?.name} on ${date}`);
      toast.success('Lab room booking submitted! Waiting for SA approval.');
      setProgram(''); setCourse(''); setLabId(''); setPurpose(''); setDate(''); setTimeStart(''); setTimeEnd('');
      setShowForm(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Book a Computer Lab</h1>
          <p className="text-sm text-gray-500 mt-1">Request a lab room for your class or group study. Your request goes to the SA for approval.</p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} className="bg-[#164ac9] hover:bg-blue-800 text-white rounded-xl font-bold shadow-md">
            <Plus className="h-4 w-4 mr-2" /> New Booking
          </Button>
        )}
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
        <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-blue-800">How Booking Works</p>
          <p className="text-xs text-blue-600 mt-0.5">Fill in your program, course, and preferred lab. The Student Assistant will review and approve or deny your request. You'll see the status update on this page.</p>
        </div>
      </div>

      {/* Booking Form */}
      {showForm && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-blue-100 rounded-xl flex items-center justify-center">
                <Building2 className="h-5 w-5 text-[#164ac9]" />
              </div>
              <h2 className="font-bold text-gray-900">Lab Room Booking Request</h2>
            </div>
            <button onClick={() => setShowForm(false)} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"><X className="h-4 w-4" /></button>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {/* Left column */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Academic Program *</label>
                <select value={program} onChange={(e) => setProgram(e.target.value)} className="h-11 w-full px-4 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">Select your program...</option>
                  {programs.map((p) => <option key={p.id} value={p.code}>{p.name} ({p.code})</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Course Name / Subject *</label>
                <Input placeholder="e.g. CS 380 – Data Structures, IT 280 – Web Dev" value={course} onChange={(e) => setCourse(e.target.value)} className="rounded-xl h-11" />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Purpose / Reason</label>
                <Input placeholder="e.g. Group study, Lab activity, Research" value={purpose} onChange={(e) => setPurpose(e.target.value)} className="rounded-xl h-11" />
              </div>
            </div>

            {/* Right column */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Select Lab Room *</label>
                <div className="grid grid-cols-3 gap-2">
                  {labs.map((lab) => (
                    <button
                      key={lab.id}
                      type="button"
                      onClick={() => setLabId(lab.id)}
                      className={`p-3 rounded-xl border text-xs font-bold transition-all ${labId === lab.id ? 'bg-[#164ac9] text-white border-[#164ac9]' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:bg-blue-50'}`}
                    >
                      <Building2 className={`h-4 w-4 mx-auto mb-1 ${labId === lab.id ? 'text-white' : 'text-gray-400'}`} />
                      {lab.name.replace('Computer Lab ', 'Lab ').replace('Laboratory', 'Lab')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Date *</label>
                <input
                  type="date"
                  value={date}
                  min={today}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 w-full px-4 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Start Time *</label>
                  <select value={timeStart} onChange={(e) => setTimeStart(e.target.value)} className="h-11 w-full px-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="">From...</option>
                    {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">End Time *</label>
                  <select value={timeEnd} onChange={(e) => setTimeEnd(e.target.value)} className="h-11 w-full px-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="">Until...</option>
                    {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
            <Button onClick={handleSubmit} disabled={isSubmitting} className="bg-[#164ac9] hover:bg-blue-800 text-white rounded-xl font-bold h-11 px-6">
              {isSubmitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Submitting...</> : <><Send className="h-4 w-4 mr-2" /> Submit Booking Request</>}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl">Cancel</Button>
          </div>
        </div>
      )}

      {/* My Bookings */}
      <div>
        <h2 className="text-sm font-bold text-gray-900 tracking-wide mb-4">My Booking Requests</h2>
        {myBookings.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <BookOpen className="h-10 w-10 text-gray-200 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-400">No booking requests yet</p>
            <p className="text-xs text-gray-400 mt-1">Click "New Booking" to request a lab room.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myBookings.map((b) => {
              const cfg = STATUS_CONFIG[b.status] || STATUS_CONFIG.pending;
              return (
                <div key={b.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-5 w-5 text-[#164ac9]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-sm text-gray-900">{b.labName}</h3>
                          <span className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border ${cfg.color}`}>
                            {cfg.icon} {cfg.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 font-medium mb-0.5">{b.courseName}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold"><CalendarDays className="h-3 w-3" /> {new Date(b.bookingDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold"><Clock className="h-3 w-3" /> {b.timeStart} – {b.timeEnd}</span>
                          <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-full">{b.programCode}</span>
                        </div>
                        {b.purpose && <p className="text-[10px] text-gray-400 mt-1">Purpose: {b.purpose}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

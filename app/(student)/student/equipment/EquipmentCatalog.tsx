"use client";

import React, { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { hasPermission } from '@/lib/security/rbac';
import { toast } from 'sonner';
import {
  Monitor, Search, Package, Cpu, Printer, Wifi, TrendingDown, TrendingUp,
  AlertTriangle, Box, X, CheckCircle2, XCircle, BookOpen, Clock, User, Layers,
  ShieldCheck, Info, GraduationCap, Hash, CalendarDays, AlertCircle, Building2
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { logAudit } from '@/lib/security/audit-log';

// ── Day helpers ──
const TODAY_DAY_CODE = (() => {
  const d = new Date().getDay(); // 0=Sun,1=Mon,...,6=Sat
  if (d === 1 || d === 4) return 'MTH';  // Mon or Thu
  if (d === 2 || d === 5) return 'TF';   // Tue or Fri
  if (d === 3) return 'WED';
  if (d === 6) return 'SAT';
  return null; // Sunday — no classes
})();

const DAY_LABEL: Record<string, string> = {
  MTH: 'Mon/Thu', TF: 'Tue/Fri', WED: 'Wednesday', SAT: 'Saturday',
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Laptop: <Monitor className="h-5 w-5" />,
  Networking: <Wifi className="h-5 w-5" />,
  Monitor: <Monitor className="h-5 w-5" />,
  Peripheral: <Box className="h-5 w-5" />,
  Microcontroller: <Cpu className="h-5 w-5" />,
  Printer: <Printer className="h-5 w-5" />,
};

function StockBadge({ qty }: { qty: number }) {
  if (qty <= 0) return <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 border border-red-100 text-red-600"><AlertTriangle className="h-3 w-3" /> OUT</span>;
  if (qty < 5) return <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-100 text-amber-600"><TrendingDown className="h-3 w-3" /> LOW</span>;
  return <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600"><TrendingUp className="h-3 w-3" /> HIGH</span>;
}

export default function EquipmentCatalog() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const equipment = useAppStore((s) => s.equipment);
  const labs = useAppStore((s) => s.labs);
  const schedules = useAppStore((s) => s.schedules);
  const users = useAppStore((s) => s.users);
  const createBooking = useAppStore((s) => s.createBooking);

  const role = currentUser?.role;
  const canBorrow = hasPermission(role, 'booking:create');
  const isTeacher = role === 'teacher';

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  // Borrow modal state
  const [borrowingEq, setBorrowingEq] = useState<string | null>(null);
  const [borrowLab, setBorrowLab] = useState('');
  const [borrowTeacher, setBorrowTeacher] = useState('');
  const [borrowScheduleId, setBorrowScheduleId] = useState('');
  const [borrowQty, setBorrowQty] = useState(1);

  const active = equipment.filter((e) => !e.archived);
  const categories = Array.from(new Set(active.map((e) => e.category)));

  const filtered = active.filter((e) => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || e.status === filterStatus;
    const matchCat = filterCategory === 'all' || e.category === filterCategory;
    return matchSearch && matchStatus && matchCat;
  });

  const STATUS_COLORS: Record<string, string> = {
    available: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    'in-use': 'bg-blue-50 text-blue-600 border-blue-100',
    maintenance: 'bg-amber-50 text-amber-600 border-amber-100',
  };

  const totalAvailable = active.filter((e) => e.status === 'available').length;
  const lowStock = active.filter((e) => (e.quantityAvailable ?? e.quantity) < 5 && (e.quantityAvailable ?? e.quantity) > 0).length;

  const teachers = users.filter((u) => u.role === 'teacher');

  // ALL classes for selected teacher (no lab filter — lab auto-fills from chosen class)
  const teacherClasses = useMemo(() => {
    if (!borrowTeacher) return [];
    return schedules.filter((s) => s.teacherId === borrowTeacher);
  }, [borrowTeacher, schedules]);

  // Selected schedule entry
  const selectedSched = useMemo(() => schedules.find((s) => s.id === borrowScheduleId), [schedules, borrowScheduleId]);

  // Day validation
  const dayMatch = selectedSched ? selectedSched.day === TODAY_DAY_CODE : null;

  const handleOpenBorrow = (eqId: string) => {
    setBorrowingEq(eqId);
    setBorrowLab('');
    setBorrowTeacher(isTeacher ? (currentUser?.id || '') : '');
    setBorrowScheduleId('');
    setBorrowQty(1);
  };

  const handleBorrow = async (eqId: string) => {
    if (!canBorrow) { toast.error('Unauthorized action.'); return; }
    if (!borrowTeacher) { toast.error('Please select an instructor.'); return; }
    if (!borrowScheduleId) { toast.error('Please select a class/subject.'); return; }

    const eq = equipment.find((e) => e.id === eqId);
    const maxQty = eq?.quantityAvailable ?? eq?.quantity ?? 1;
    if (borrowQty < 1 || borrowQty > maxQty) {
      toast.error(`Quantity must be between 1 and ${maxQty}.`); return;
    }

    const sched = selectedSched;
    const teacherUser = users.find((u) => u.id === borrowTeacher);
    const teacherName = teacherUser?.name || '';

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);
    const userId = currentUser?.id || '';

    await createBooking(userId, eqId, dueDate.toISOString().split('T')[0], {
      labName: borrowLab,
      teacherId: borrowTeacher,
      teacherName,
      timeSlot: sched?.time || '',
      subjectName: sched?.subject || '',
      section: sched?.section || '',
      classValidated: !!sched,
      borrowerName: currentUser?.name || '',
      borrowerSchoolId: currentUser?.schoolId || '',
      borrowerRole: isTeacher ? 'teacher' : 'student',
      quantity: borrowQty,
    });

    logAudit('BOOKING_CREATED', userId, currentUser?.name || '', role || '', `Requested ${borrowQty}x ${eq?.name} — ${sched?.subject} ${sched?.section || ''}`);

    if (!dayMatch && dayMatch !== null) {
      toast.success(`Request submitted! Note: ${sched?.subject} is scheduled for ${DAY_LABEL[sched?.day || ''] || sched?.day} — SA will verify. Present your ID (${currentUser?.schoolId}) to the SA.`, { duration: 7000 });
    } else {
      toast.success(`Request submitted! Present your ID (${currentUser?.schoolId}) to the SA on duty.`, { duration: 5000 });
    }
    setBorrowingEq(null);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Equipment Catalog</h1>
        <p className="text-sm text-gray-500 mt-1">Browse and request lab equipment. SA approval required for all borrows.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Items</p><p className="text-2xl font-bold text-gray-900 mt-1">{active.length}</p></div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100"><p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Available</p><p className="text-2xl font-bold text-emerald-600 mt-1">{totalAvailable}</p></div>
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100"><p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Low Stock</p><p className="text-2xl font-bold text-amber-600 mt-1">{lowStock}</p></div>
      </div>

      {/* Borrow notice */}
      {canBorrow && (
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-xl p-4">
          <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-700 font-medium">
            Click <strong>Request Borrow</strong>. You will need to select your <strong>Instructor → Class/Subject</strong>. The system verifies the class schedule automatically. Present your <strong>School ID</strong> to the SA on duty when collecting.
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          <Input placeholder="Search equipment..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11 rounded-xl" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="h-11 px-4 pr-8 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:outline-none">
          <option value="all">All Status</option>
          <option value="available">Available</option>
          <option value="in-use">In Use</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="h-11 px-4 pr-8 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:outline-none">
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Equipment Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((eq) => {
          const qty = eq.quantityAvailable ?? eq.quantity ?? 0;
          const isBorrowing = borrowingEq === eq.id;
          return (
            <div key={eq.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all duration-300 ${isBorrowing ? 'border-blue-300 shadow-blue-100 shadow-lg' : 'border-gray-100 hover:shadow-md'}`}>
              {/* Image */}
              <div className="h-32 bg-gray-50 flex items-center justify-center relative">
                {eq.imageUrl ? (
                  <img src={eq.imageUrl} alt={eq.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-gray-300">{CATEGORY_ICONS[eq.category] || <Package className="h-10 w-10" />}</div>
                )}
                <span className={`absolute top-2 left-2 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest rounded-full border ${STATUS_COLORS[eq.status]}`}>{eq.status}</span>
              </div>

              {/* Info */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">{eq.name}</h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">{eq.category}</p>
                  </div>
                  <StockBadge qty={qty} />
                </div>
                <p className="text-xs text-gray-500 mt-2">{qty > 0 ? `${qty} unit${qty !== 1 ? 's' : ''} available` : 'None available'}</p>

                {canBorrow && qty > 0 && !isBorrowing && (
                  <Button size="sm" className="w-full mt-3 bg-[#164ac9] hover:bg-blue-800 rounded-xl text-xs font-bold" onClick={() => handleOpenBorrow(eq.id)}>
                    <Package className="h-3 w-3 mr-1.5" /> Request Borrow
                  </Button>
                )}
                {canBorrow && qty <= 0 && (
                  <p className="text-[10px] font-bold text-red-400 text-center mt-3 uppercase tracking-widest">Not Available</p>
                )}
              </div>

              {/* ── Borrow Form ── */}
              {isBorrowing && (
                <div className="px-4 pb-5 pt-0 border-t border-blue-100 bg-blue-50/30 space-y-3">
                  <div className="flex items-center justify-between pt-3 mb-1">
                    <p className="text-xs font-bold text-[#164ac9]">Borrow Request Form</p>
                    <button onClick={() => setBorrowingEq(null)} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
                  </div>

                  {/* School ID */}
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Your School ID <span className="text-gray-400">(present to SA)</span></label>
                    <div className="flex items-center gap-2 h-9 rounded-lg border border-gray-200 bg-gray-50 px-3">
                      <Hash className="h-3 w-3 text-gray-400" />
                      <span className="text-xs font-bold text-gray-700">{currentUser?.schoolId || '—'}</span>
                    </div>
                  </div>

                  {/* Removed standalone Lab field — lab auto-fills from class selection below */}


                  {/* Teacher/Instructor */}
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Instructor</label>
                    {isTeacher ? (
                      <div className="flex items-center gap-2 h-9 rounded-lg border border-gray-200 bg-gray-50 px-3">
                        <GraduationCap className="h-3 w-3 text-gray-400" />
                        <span className="text-xs font-bold text-gray-700">{currentUser?.name}</span>
                      </div>
                    ) : (
                      <select value={borrowTeacher} onChange={(e) => { setBorrowTeacher(e.target.value); setBorrowScheduleId(''); }}
                        className="w-full h-9 rounded-lg border border-gray-200 px-3 text-xs bg-white">
                        <option value="">— Select Instructor —</option>
                        {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    )}
                  </div>

                  {/* Class/Subject — shows ALL teacher classes, lab auto-fills */}
                  {borrowTeacher && (
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Class / Subject</label>
                      {teacherClasses.length > 0 ? (
                        <select value={borrowScheduleId} onChange={(e) => {
                          setBorrowScheduleId(e.target.value);
                          // Auto-fill lab from selected class
                          const sched = schedules.find((s) => s.id === e.target.value);
                          if (sched) setBorrowLab(sched.lab);
                          else setBorrowLab('');
                        }}
                          className="w-full h-9 rounded-lg border border-gray-200 px-3 text-xs bg-white">
                          <option value="">— Select Your Class —</option>
                          {teacherClasses.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.subject}{s.section ? ` · ${s.section}` : ''} · {s.lab} · {s.time} ({DAY_LABEL[s.day] || s.day})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                          <p className="text-[10px] text-amber-700 font-bold">No scheduled classes found for this instructor.</p>
                          <p className="text-[10px] text-amber-600 mt-0.5">SA will verify the class manually.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Lab Room — auto-filled from class, read-only */}
                  {selectedSched && (
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Lab Room <span className="text-gray-400">(from class)</span></label>
                      <div className="flex items-center gap-2 h-9 rounded-lg border border-gray-200 bg-gray-50 px-3">
                        <Building2 className="h-3 w-3 text-gray-400" />
                        <span className="text-xs font-bold text-gray-700">{selectedSched.lab}</span>
                        <span className="ml-auto text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-full">AUTO</span>
                      </div>
                    </div>
                  )}

                  {/* Day validation warning */}
                  {selectedSched && dayMatch === false && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-bold text-amber-700">Day Mismatch</p>
                        <p className="text-[10px] text-amber-600">{selectedSched.subject} runs on {DAY_LABEL[selectedSched.day] || selectedSched.day}. Today is {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()]}. SA will verify.</p>
                      </div>
                    </div>
                  )}

                  {/* Section + verification badge */}
                  {selectedSched && (
                    <div className="space-y-2">
                      {selectedSched.section && (
                        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
                          <Layers className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                          <p className="text-[10px] font-bold text-indigo-700">Section: <span className="text-indigo-900">{selectedSched.section}</span> — SA will verify this against your ID card</p>
                        </div>
                      )}
                      <div className={`flex items-center gap-2 rounded-lg px-3 py-2 ${dayMatch ? 'bg-emerald-50 border border-emerald-100' : 'bg-blue-50 border border-blue-100'}`}>
                        <ShieldCheck className={`h-3.5 w-3.5 flex-shrink-0 ${dayMatch ? 'text-emerald-600' : 'text-blue-500'}`} />
                        <p className={`text-[10px] font-bold ${dayMatch ? 'text-emerald-700' : 'text-blue-700'}`}>
                          {dayMatch
                            ? `✅ Schedule verified — ${selectedSched.subject} is scheduled today in ${borrowLab}`
                            : `📋 Schedule found in system — SA will verify timing`}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Quantity for teachers */}
                  {isTeacher && (
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">
                        Quantity <span className="text-gray-400">(max {eq.quantityAvailable ?? eq.quantity})</span>
                      </label>
                      <input type="number" min={1} max={eq.quantityAvailable ?? eq.quantity ?? 1}
                        value={borrowQty} onChange={(e) => setBorrowQty(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full h-9 rounded-lg border border-gray-200 px-3 text-xs" />
                    </div>
                  )}

                  {/* Submit */}
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" className="bg-[#164ac9] hover:bg-blue-800 text-xs w-full h-9 font-bold" onClick={() => handleBorrow(eq.id)}>
                      <ShieldCheck className="h-3 w-3 mr-1.5" /> Submit Request
                    </Button>
                    <Button size="sm" variant="outline" className="text-xs w-full h-9" onClick={() => setBorrowingEq(null)}>Cancel</Button>
                  </div>

                  <p className="text-[10px] text-gray-400 text-center">
                    ⚠️ Present your ID <strong>{currentUser?.schoolId}</strong> to the SA on duty to collect the item.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <Package className="h-8 w-8 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-400">No equipment found.</p>
        </div>
      )}
    </div>
  );
}

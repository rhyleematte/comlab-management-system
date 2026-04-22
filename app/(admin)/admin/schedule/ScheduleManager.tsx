"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { toast } from 'sonner';
import {
  CalendarDays, Plus, Pencil, Trash2, X, Save, Clock, BookOpen, User, Building2, GraduationCap, Layers
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const DAYS = ['MTH', 'TF', 'WED', 'SAT'] as const;
const DAY_LABELS: Record<string, string> = { MTH: 'Monday / Thursday', TF: 'Tuesday / Friday', WED: 'Wednesday', SAT: 'Saturday' };
const SA_NAMES = ['Laurence', 'Michael', 'Keziah', 'Iver', 'Donnel'];
const SA_IDS: Record<string, string> = { Laurence: '55-laurence', Michael: '55-michael', Keziah: '55-keziah', Iver: '55-iver', Donnel: '55-donnel' };

export default function ScheduleManager() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const schedules = useAppStore((s) => s.schedules);
  const saSchedules = useAppStore((s) => s.saSchedules);
  const addSchedule = useAppStore((s) => s.addSchedule);
  const updateSchedule = useAppStore((s) => s.updateSchedule);
  const deleteSchedule = useAppStore((s) => s.deleteSchedule);
  const addSASchedule = useAppStore((s) => s.addSASchedule);
  const updateSASchedule = useAppStore((s) => s.updateSASchedule);
  const deleteSASchedule = useAppStore((s) => s.deleteSASchedule);

  const [activeTab, setActiveTab] = useState<'class' | 'sa'>('class');
  const [dayFilter, setDayFilter] = useState<string>('MTH');

  // Class schedule form
  const [showClassForm, setShowClassForm] = useState(false);
  const [editClassId, setEditClassId] = useState<string | null>(null);
  const [csSubject, setCsSubject] = useState('');
  const [csSection, setCsSection] = useState('');
  const [csTime, setCsTime] = useState('');
  const [csLab, setCsLab] = useState('Lab 1');
  const [csDay, setCsDay] = useState('MTH');

  // SA schedule form
  const [showSAForm, setShowSAForm] = useState(false);
  const [editSAId, setEditSAId] = useState<string | null>(null);
  const [saSAName, setSaSAName] = useState('Laurence');
  const [saDay, setSaDay] = useState('MTH');
  const [saTimeSlot, setSaTimeSlot] = useState('');
  const [saType, setSaType] = useState<'DUTY' | 'OJT'>('DUTY');
  const [saDetails, setSaDetails] = useState('');

  const resetClassForm = () => { setCsSubject(''); setCsSection(''); setCsTime(''); setCsLab('Lab 1'); setCsDay('MTH'); setEditClassId(null); setShowClassForm(false); };
  const resetSAForm = () => { setSaSAName('Laurence'); setSaDay('MTH'); setSaTimeSlot(''); setSaType('DUTY'); setSaDetails(''); setEditSAId(null); setShowSAForm(false); };

  const handleSaveClass = async () => {
    if (!csSubject.trim() || !csTime.trim()) { toast.error('Subject and Time Slot are required.'); return; }
    if (editClassId) {
      await updateSchedule(editClassId, { subject: csSubject, section: csSection, time: csTime, lab: csLab, day: csDay });
      toast.success('Class schedule updated!');
    } else {
      await addSchedule({ teacherId: currentUser?.id || '33333333-3333-3333-3333-333333333333', subject: csSubject, section: csSection, time: csTime, lab: csLab, day: csDay, status: 'upcoming' });
      toast.success('Class schedule added!');
    }
    resetClassForm();
  };

  const handleDeleteClass = async (id: string) => {
    await deleteSchedule(id);
    toast.success('Class schedule deleted!');
  };

  const handleEditClass = (s: any) => {
    setEditClassId(s.id); setCsSubject(s.subject); setCsSection(s.section || ''); setCsTime(s.time); setCsLab(s.lab); setCsDay(s.day); setShowClassForm(true);
  };

  const handleSaveSA = () => {
    if (!saTimeSlot.trim()) { toast.error('Time Slot is required.'); return; }
    const saId = SA_IDS[saSAName] || '55-laurence';
    if (editSAId) {
      updateSASchedule(editSAId, { saId, saName: saSAName, day: saDay, timeSlot: saTimeSlot, type: saType, details: saDetails || undefined });
      toast.success('SA schedule updated!');
    } else {
      addSASchedule({ saId, saName: saSAName, day: saDay, timeSlot: saTimeSlot, type: saType, details: saDetails || undefined });
      toast.success('SA schedule added!');
    }
    resetSAForm();
  };

  const handleDeleteSA = (id: string) => {
    deleteSASchedule(id);
    toast.success('SA schedule entry deleted!');
  };

  const handleEditSA = (s: any) => {
    setEditSAId(s.id); setSaSAName(s.saName); setSaDay(s.day); setSaTimeSlot(s.timeSlot); setSaType(s.type); setSaDetails(s.details || ''); setShowSAForm(true);
  };

  const filteredClassSchedules = schedules.filter((s) => s.day === dayFilter);
  const filteredSASchedules = saSchedules.filter((s) => s.day === dayFilter || (dayFilter === 'WED' && s.day === 'WEDNESDAY'));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schedule Manager</h1>
          <p className="text-sm text-gray-500 mt-1">Manage class schedules and SA duty assignments · 2nd Semester S.Y. 2025-2026</p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        <button onClick={() => setActiveTab('class')} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors ${activeTab === 'class' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          <CalendarDays className="h-4 w-4" /> Class Schedule
        </button>
        <button onClick={() => setActiveTab('sa')} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors ${activeTab === 'sa' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          <User className="h-4 w-4" /> SA Duty Schedule
        </button>
      </div>

      {/* Day filter pills */}
      <div className="flex gap-2 flex-wrap">
        {DAYS.map((d) => (
          <button key={d} onClick={() => setDayFilter(d)} className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${dayFilter === d ? 'bg-indigo-600 text-white' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}>
            {DAY_LABELS[d]}
          </button>
        ))}
      </div>

      {/* ── CLASS SCHEDULE TAB ── */}
      {activeTab === 'class' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-gray-800 text-lg">Class Entries · {DAY_LABELS[dayFilter]}</h2>
            <Button onClick={() => { resetClassForm(); setCsDay(dayFilter); setShowClassForm(true); }} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md">
              <Plus className="h-4 w-4 mr-2" /> Add Entry
            </Button>
          </div>

          {/* Add / Edit form */}
          {showClassForm && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg animate-in slide-in-from-top duration-300">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-gray-900">{editClassId ? 'Edit Class Entry' : 'Add Class Entry'}</h3>
                <button onClick={resetClassForm} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Subject *</label>
                  <Input placeholder="e.g. IT 250" value={csSubject} onChange={(e) => setCsSubject(e.target.value)} className="rounded-xl h-11" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Section</label>
                  <Input placeholder="e.g. IT-21" value={csSection} onChange={(e) => setCsSection(e.target.value)} className="rounded-xl h-11" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Time Slot *</label>
                  <Input placeholder="e.g. 07:30 AM - 09:00 AM" value={csTime} onChange={(e) => setCsTime(e.target.value)} className="rounded-xl h-11" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Lab</label>
                  <select value={csLab} onChange={(e) => setCsLab(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium">
                    {Array.from({ length: 9 }).map((_, i) => <option key={i} value={`Lab ${i + 1}`}>Lab {i + 1}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Day</label>
                  <select value={csDay} onChange={(e) => setCsDay(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium">
                    {DAYS.map((d) => <option key={d} value={d}>{DAY_LABELS[d]}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
                <Button onClick={handleSaveClass} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"><Save className="h-4 w-4 mr-2" /> {editClassId ? 'Update' : 'Save'}</Button>
                <Button variant="outline" onClick={resetClassForm} className="rounded-xl">Cancel</Button>
              </div>
            </div>
          )}

          {/* Class schedule table */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest"><Clock className="h-3 w-3 inline mr-1" />Time</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest"><BookOpen className="h-3 w-3 inline mr-1" />Subject</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest"><Layers className="h-3 w-3 inline mr-1" />Section</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest"><Building2 className="h-3 w-3 inline mr-1" />Lab</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClassSchedules.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-sm text-gray-400 font-medium">No class entries for this day.</td></tr>
                ) : filteredClassSchedules.map((s) => (
                  <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="p-3 text-xs font-bold text-gray-700 whitespace-nowrap">{s.time}</td>
                    <td className="p-3 text-xs font-bold text-indigo-700">{s.subject}</td>
                    <td className="p-3 text-xs text-gray-600 font-medium">{s.section || '—'}</td>
                    <td className="p-3 text-xs text-gray-600 font-medium">{s.lab}</td>
                    <td className="p-3 text-right">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => handleEditClass(s)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => handleDeleteClass(s.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SA DUTY SCHEDULE TAB ── */}
      {activeTab === 'sa' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-gray-800 text-lg">SA Duty Entries · {DAY_LABELS[dayFilter]}</h2>
            <Button onClick={() => { resetSAForm(); setSaDay(dayFilter); setShowSAForm(true); }} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md">
              <Plus className="h-4 w-4 mr-2" /> Add Entry
            </Button>
          </div>

          {/* Add / Edit form */}
          {showSAForm && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg animate-in slide-in-from-top duration-300">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-gray-900">{editSAId ? 'Edit SA Entry' : 'Add SA Entry'}</h3>
                <button onClick={resetSAForm} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">SA Name *</label>
                  <select value={saSAName} onChange={(e) => setSaSAName(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium">
                    {SA_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Day *</label>
                  <select value={saDay} onChange={(e) => setSaDay(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium">
                    {DAYS.map((d) => <option key={d} value={d}>{DAY_LABELS[d]}</option>)}
                    <option value="WEDNESDAY">Wednesday (alt)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Time Slot *</label>
                  <Input placeholder="e.g. 7:00 AM - 4:30 PM" value={saTimeSlot} onChange={(e) => setSaTimeSlot(e.target.value)} className="rounded-xl h-11" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Type *</label>
                  <select value={saType} onChange={(e) => setSaType(e.target.value as 'DUTY' | 'OJT')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium">
                    <option value="DUTY">DUTY</option>
                    <option value="OJT">OJT</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Details</label>
                  <Input placeholder="e.g. CS 380, Tuesday only" value={saDetails} onChange={(e) => setSaDetails(e.target.value)} className="rounded-xl h-11" />
                </div>
              </div>
              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
                <Button onClick={handleSaveSA} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"><Save className="h-4 w-4 mr-2" /> {editSAId ? 'Update' : 'Save'}</Button>
                <Button variant="outline" onClick={resetSAForm} className="rounded-xl">Cancel</Button>
              </div>
            </div>
          )}

          {/* SA schedule table */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest"><User className="h-3 w-3 inline mr-1" />SA Name</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest"><Clock className="h-3 w-3 inline mr-1" />Time</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Type</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Details</th>
                  <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSASchedules.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-sm text-gray-400 font-medium">No SA entries for this day.</td></tr>
                ) : filteredSASchedules.map((s) => (
                  <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="p-3 text-xs font-bold text-gray-700">{s.saName}</td>
                    <td className="p-3 text-xs font-bold text-gray-600 whitespace-nowrap">{s.timeSlot}</td>
                    <td className="p-3">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${s.type === 'DUTY' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>{s.type}</span>
                    </td>
                    <td className="p-3 text-xs text-gray-500 font-medium">{s.details || '—'}</td>
                    <td className="p-3 text-right">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => handleEditSA(s)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => handleDeleteSA(s.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

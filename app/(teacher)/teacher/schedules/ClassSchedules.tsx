"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { Calendar, Clock, MapPin } from 'lucide-react';

export default function ClassSchedules() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const schedules = useAppStore((s) => s.schedules);
  const labs = useAppStore((s) => s.labs);
  const userId = currentUser?.id || '';
  const mySchedules = schedules.filter((s) => s.teacherId === userId);

  const [activeDayTab, setActiveDayTab] = useState<'MTH' | 'TF' | 'WED' | 'SAT'>('MTH');

  const STATUS_COLORS: Record<string, string> = {
    ongoing: 'bg-blue-50 text-[#164ac9] border-blue-100',
    upcoming: 'bg-gray-50 text-gray-500 border-gray-200',
    completed: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  };

  const TIME_SLOTS_MTH_TF = [
    '07:30 AM - 09:00 AM',
    '09:00 AM - 10:30 AM',
    '10:30 AM - 12:00 PM',
    '01:00 PM - 02:30 PM',
    '02:30 PM - 04:00 PM',
    '04:00 PM - 05:30 PM',
    '05:30 PM - 07:00 PM',
  ];
  const TIME_SLOTS_WED = [
    '07:30 AM - 09:00 AM',
    '09:00 AM - 10:30 AM',
    '10:30 AM - 12:00 PM',
    '01:00 PM - 02:30 PM',
    '02:30 PM - 04:00 PM',
    '04:00 PM - 05:30 PM',
    '05:30 PM - 07:00 PM',
  ];
  const TIME_SLOTS_SAT = [
    '08:00 AM - 10:00 AM',
    '10:00 AM - 12:00 PM',
    '01:00 PM - 03:00 PM',
    '03:00 PM - 05:00 PM',
  ];

  const timeSlots =
    activeDayTab === 'SAT' ? TIME_SLOTS_SAT :
    activeDayTab === 'WED' ? TIME_SLOTS_WED :
    TIME_SLOTS_MTH_TF;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Class Schedules</h1>
        <p className="text-sm text-gray-500 mt-1">Your assigned classes and the full Master Laboratory Matrix.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Classes</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{mySchedules.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Labs Used</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{new Set(mySchedules.map((s) => s.lab)).size}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Today</p>
          <p className="text-lg font-bold text-gray-900 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long' })}</p>
        </div>
      </div>

      {/* My classes list */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">My Classes</h2>
        {mySchedules.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
            <Calendar className="h-8 w-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-400">No classes scheduled.</p>
          </div>
        ) : mySchedules.map((s) => (
          <div key={s.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden hover:shadow-md transition-shadow">
            <div className={`absolute left-0 top-0 bottom-0 w-[5px] ${s.status === 'ongoing' ? 'bg-[#164ac9]' : 'bg-gray-200'}`} />
            <div className="flex items-center justify-between pl-4">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">{s.subject}</h3>
                <div className="flex items-center gap-4 mt-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500"><Clock className="h-3.5 w-3.5" /> {s.time}</span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500"><MapPin className="h-3.5 w-3.5" /> {s.lab}</span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500"><Calendar className="h-3.5 w-3.5" /> {s.day}</span>
                </div>
              </div>
              <span className={`px-4 py-1.5 rounded-xl text-xs font-bold border capitalize ${STATUS_COLORS[s.status]}`}>{s.status}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── Master Laboratory Matrix ── */}
      <div className="bg-white border border-gray-100 rounded-[2rem] p-8 overflow-hidden shadow-sm">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">Master Laboratory Matrix</h2>
            <p className="text-sm font-semibold text-gray-500 mt-1">2nd Semester S.Y. 2025-2026</p>
          </div>
          <div className="flex bg-[#f8fafc] p-1 rounded-xl shadow-inner border border-gray-100 flex-wrap gap-1">
            {(['MTH', 'TF', 'WED', 'SAT'] as const).map((day) => (
              <button
                key={day}
                onClick={() => setActiveDayTab(day)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeDayTab === day ? 'bg-[#164ac9] text-white shadow-md' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {day === 'MTH' ? 'MONDAY | THURSDAY' : day === 'TF' ? 'TUESDAY | FRIDAY' : day === 'WED' ? 'WEDNESDAY' : 'SATURDAY'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-r border-gray-200 bg-gray-100 w-32 sticky left-0 z-10">Time</th>
                {Array.from({ length: 9 }).map((_, i) => (
                  <th key={`lab-${i + 1}`} className="p-3 text-[11px] font-bold text-gray-700 text-center border-r border-gray-100 min-w-[140px]">Lab {i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((timeSlot) => (
                <tr key={timeSlot} className="border-b border-gray-100 hover:bg-blue-50/20 transition-colors">
                  <td className="p-3 text-[10px] font-bold text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap sticky left-0 z-10">{timeSlot}</td>
                  {Array.from({ length: 9 }).map((_, colIndex) => {
                    const labNum = colIndex + 1;
                    const match = schedules.find((s) =>
                      s.lab === `Lab ${labNum}` &&
                      s.day === activeDayTab &&
                      s.time === timeSlot
                    );
                    return (
                      <td key={`cell-${timeSlot}-${colIndex}`} className="p-2 border-r border-gray-100 text-center align-middle relative group">
                        {match ? (
                          <div className={`p-2 rounded-md ${match.teacherId === userId ? 'bg-[#164ac9] text-white shadow-sm ring-2 ring-blue-300' : 'bg-purple-100/60 text-purple-900 border border-purple-200'} h-full flex flex-col justify-center`}>
                            <span className="text-[10px] font-bold block leading-tight">{match.subject}</span>
                            <span className="text-[8px] font-semibold mt-1 opacity-80 uppercase tracking-wide">{match.section || (match.teacherId === userId ? 'YOUR CLASS' : '')}</span>
                          </div>
                        ) : (
                          <div className="h-10 text-gray-300 flex items-center justify-center text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">Available</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 mt-6 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-[#164ac9]" />
            <span className="text-[11px] font-semibold text-gray-500">Your Classes</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-purple-100 border border-purple-200" />
            <span className="text-[11px] font-semibold text-gray-500">Other Classes</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gray-50 border border-gray-200" />
            <span className="text-[11px] font-semibold text-gray-500">Free / Available</span>
          </div>
        </div>
      </div>

      {/* Lab Availability */}
      <div>
        <h2 className="text-sm font-bold text-gray-900 tracking-wide mb-4">Lab Availability (Live)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {labs.map((l) => {
            const pct = Math.round((l.occupiedUnits / l.totalUnits) * 100);
            return (
              <div key={l.id} className="bg-white p-4 rounded-xl border border-gray-100 flex items-center justify-between">
                <div><p className="font-bold text-sm text-gray-900">{l.name}</p><p className="text-[10px] text-gray-500">{l.location}</p></div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">{l.totalUnits - l.occupiedUnits} free</p>
                  <div className="w-20 h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                    <div className={`h-full rounded-full ${pct > 80 ? 'bg-red-500' : pct > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

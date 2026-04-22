"use client";

import React from 'react';
import { useAppStore } from '@/lib/store';
import { User, ShieldAlert, CheckCircle2, UserX, Clock } from 'lucide-react';

// Parse "7:00 AM" or "4:30 PM" to minutes from midnight
function parseTimeToMinutes(t: string): number | null {
  const match = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?$/);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const modifier = match[3]?.toUpperCase();
  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

// Map weekday name to SA schedule day code
function getDayCode(dayName: string): string[] {
  const d = dayName.toUpperCase();
  if (d === 'MONDAY' || d === 'THURSDAY') return ['MTH'];
  if (d === 'TUESDAY' || d === 'FRIDAY') return ['TF'];
  if (d === 'WEDNESDAY') return ['WEDNESDAY', 'WED'];
  if (d === 'SATURDAY') return ['SAT', 'SATURDAY'];
  return [];
}

export function SAInfoCard({ labId }: { labId: number | null }) {
  const saAssignments = useAppStore((s) => s.saAssignments);
  const saSchedules = useAppStore((s) => s.saSchedules);

  if (!labId) return null;

  // Find SA assigned to this lab
  const assignment = saAssignments.find((a) => a.isActive && a.labIds.includes(labId));

  // Determine current on-duty SAs from saSchedules
  const now = new Date();
  const dayName = now.toLocaleDateString('en-US', { weekday: 'long' });
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const dayCodes = getDayCode(dayName);

  // Filter SA schedules for today + currently on DUTY
  const onDutySAs = saSchedules.filter((s) => {
    if (s.type !== 'DUTY') return false;
    if (!dayCodes.some((code) => s.day === code)) return false;

    // Parse time slot "7:00 AM - 4:30 PM"
    const parts = s.timeSlot.split(' - ');
    if (parts.length !== 2) return false;
    const start = parseTimeToMinutes(parts[0]);
    const end = parseTimeToMinutes(parts[1]);
    if (start === null || end === null) return false;
    return currentMinutes >= start && currentMinutes < end;
  });

  const isOnDuty = onDutySAs.length > 0;
  const onDutyNames = [...new Set(onDutySAs.map((s) => s.saName))].join(', ');

  // Get today's duty slots for display
  const todayDutySlots = saSchedules.filter((s) =>
    s.type === 'DUTY' && dayCodes.some((code) => s.day === code)
  );

  let statusText = "No SA Available";
  let statusColor = "text-red-700 bg-red-50 border-red-200";
  let StatusIcon = UserX;

  if (isOnDuty) {
    statusText = "SA On Duty";
    statusColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
    StatusIcon = CheckCircle2;
  } else if (assignment || todayDutySlots.length > 0) {
    statusText = "SA Assigned (Off Hours)";
    statusColor = "text-amber-700 bg-amber-50 border-amber-200";
    StatusIcon = ShieldAlert;
  }

  return (
    <div className={`bg-white rounded-xl border p-5 shadow-sm space-y-4 transition-all duration-300 ${statusColor.split(' ')[2]}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <User className="h-4 w-4 text-blue-600" /> Current SA Duty Status
        </h3>
        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${statusColor}`}>
          <StatusIcon className="h-3 w-3" />
          {statusText}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Assigned SA</p>
          <p className="text-sm font-medium text-gray-800">{assignment ? assignment.saName : "Unassigned"}</p>
          {assignment && (
            <p className="text-[10px] text-gray-400 mt-0.5">
              Labs {assignment.labIds.join(' & ')} · Since {new Date(assignment.assignedAt).toLocaleDateString()}
            </p>
          )}
        </div>
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Currently On-Duty</p>
          <p className="text-sm font-medium text-gray-800 flex items-center gap-2">
            {isOnDuty ? onDutyNames : "None"}
            {isOnDuty && <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>}
          </p>
          {todayDutySlots.length > 0 && (
            <div className="flex items-center gap-1 mt-1 flex-wrap">
              <Clock className="h-3 w-3 text-gray-400" />
              <p className="text-[10px] text-gray-400">
                Today: {[...new Set(todayDutySlots.map((s) => `${s.saName} ${s.timeSlot}`))].slice(0, 3).join(', ')}{todayDutySlots.length > 3 ? '…' : ''}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Current Time Check</p>
        <p className="text-xs text-gray-600 font-medium">
          {dayName}, {now.toLocaleTimeString()} · Lab {labId}
        </p>
      </div>
    </div>
  );
}

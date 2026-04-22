import { Schedule } from './types';

export function isTimeInRange(currentTime: string, range: string): boolean {
  // Handles both "HH:mm-HH:mm" and "07:30 AM - 09:00 AM" formats
  const separator = range.includes(' - ') ? ' - ' : '-';
  const [startStr, endStr] = range.split(separator).map(s => s.trim());
  if (!startStr || !endStr) return false;

  const current = parseTime(currentTime);
  const start = parseTime(startStr);
  const end = parseTime(endStr);
  
  if (start == null || end == null || current == null) return false;
  return current >= start && current < end;
}

function parseTime(t: string): number | null {
  // Convert "07:00 AM", "01:30 PM", or "13:30" to minutes from midnight
  const match = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?$/);
  if (!match) return null;
  
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const modifier = match[3]?.toUpperCase();

  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

// Map weekday name to schedule day code
function getDayCode(dayName: string): string {
  const d = dayName.toLowerCase();
  if (d === 'monday' || d === 'thursday') return 'MTH';
  if (d === 'tuesday' || d === 'friday') return 'TF';
  if (d === 'wednesday') return 'WED';
  if (d === 'saturday') return 'SAT';
  return '';
}

export function isLabOccupiedByClass(labName: string, schedules: Schedule[], currentDayName: string, currentTimeString: string): boolean {
  const dayCode = getDayCode(currentDayName);
  if (!dayCode) return false;

  return schedules.some((s) => {
    if (s.lab !== labName) return false;
    
    // Day check: match day code
    if (s.day !== dayCode) return false;

    // Time check
    return isTimeInRange(currentTimeString, s.time);
  });
}

export function getCurrentTimeStrings() {
  const now = new Date();
  const dayName = now.toLocaleDateString('en-US', { weekday: 'long' });
  const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return { dayName, timeString };
}

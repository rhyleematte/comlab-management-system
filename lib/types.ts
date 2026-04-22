// ── Core Entity Types for ComLab Connect ──

export type UserRole = 'student' | 'teacher' | 'sa' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  schoolId: string;
  birthday: string; // MMDDYYYY
}

export type EquipmentStatus = 'available' | 'in-use' | 'maintenance';

export interface Equipment {
  id: string;
  name: string;
  category: string;
  status: EquipmentStatus;
  assignedTo: string | null; // userId
  lab: string;
  quantity: number;
  quantityAvailable: number;
  imageUrl?: string;
  archived: boolean;
}

export type BookingStatus = 'pending' | 'approved' | 'denied' | 'completed';

export interface Booking {
  id: string;
  userId: string;
  equipmentId: string;
  programCode?: string;
  status: BookingStatus;
  dueDate: string;
  createdAt: string;
  // Borrower info
  borrowerName?: string;
  borrowerSchoolId?: string;
  borrowerRole?: 'student' | 'teacher';
  // Class validation
  labName?: string;
  teacherId?: string;
  teacherName?: string;
  timeSlot?: string;
  subjectName?: string;
  classValidated?: boolean;
  // Quantity (teachers can request > 1)
  quantity?: number;
  // Section verification (e.g. IT-21)
  section?: string;
  // Equipment name stored at booking time (so SA can see it even if inventory changes)
  equipmentName?: string;
}

// Lab Room Booking (student books an entire lab room)
export type LabBookingStatus = 'pending' | 'approved' | 'denied';

export interface LabBooking {
  id: string;
  userId: string;
  userName: string;
  programCode: string;
  courseName: string;
  labId: number;
  labName: string;
  purpose: string;
  bookingDate: string;
  timeStart: string;
  timeEnd: string;
  status: LabBookingStatus;
  createdAt: string;
}

export type AuditAction =
  | 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT'
  | 'UNAUTHORIZED_ACCESS' | 'EQUIPMENT_ADDED' | 'EQUIPMENT_UPDATED' | 'EQUIPMENT_DELETED'
  | 'BOOKING_CREATED' | 'BOOKING_APPROVED' | 'BOOKING_DENIED'
  | 'TICKET_CREATED' | 'TICKET_RESOLVED' | 'TICKET_ESCALATED'
  | 'USER_CREATED' | 'USER_UPDATED' | 'USER_DELETED'
  | 'SOFTWARE_REQUESTED' | 'SOFTWARE_APPROVED' | 'SOFTWARE_DENIED'
  | 'SETTING_UPDATED' | 'REPORT_SUBMITTED' | 'LAB_BOOKING_CREATED' | 'LAB_BOOKING_APPROVED' | 'LAB_BOOKING_DENIED'
  | 'BOOKING_COMPLETED' | 'BOOKING_STATUS_UPDATED';

export type Permission =
  | 'inventory:read' | 'inventory:create' | 'inventory:update' | 'inventory:delete'
  | 'booking:create' | 'booking:approve' | 'booking:view'
  | 'ticket:create' | 'ticket:update' | 'ticket:view'
  | 'report:create' | 'report:view'
  | 'software:request' | 'software:approve' | 'software:view'
  | 'user:create' | 'user:update' | 'user:delete' | 'user:view'
  | 'settings:update';

export type TicketPriority = 'high' | 'medium' | 'low';
export type TicketStatus = 'open' | 'in-progress' | 'resolved';
export type TicketType = 'incident' | 'lost-item' | 'hardware' | 'software';

export interface Ticket {
  id: string;
  userId: string;
  type: 'incident' | 'lost-item';
  title: string;
  description: string;
  imageUrl?: string;
  claimedBySchoolId?: string;
  status: 'open' | 'in-progress' | 'resolved';
  priority: 'low' | 'medium' | 'high';
  lab: string;
  createdAt: string;
  updatedAt: string;
}

export interface Program {
  id: string;
  code: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export type SoftwareRequestStatus = 'pending' | 'approved' | 'installed' | 'denied';

export interface SoftwareRequest {
  id: string;
  teacherId: string;
  softwareName: string;
  lab: string; // assigned by Admin; empty initially
  status: SoftwareRequestStatus;
  createdAt: string;
}

export interface Report {
  id: string;
  teacherId: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface Lab {
  id: string;
  name: string;
  location: string;
  totalUnits: number;
  occupiedUnits: number;
  status: 'available' | 'occupied' | 'maintenance';
  overrideOpen?: boolean | null; // SA manual override: null = follow schedule, true = force open, false = force closed
}

export interface Schedule {
  id: string;
  teacherId: string;
  subject: string;
  time: string;
  lab: string;
  day: string;
  section?: string;
  status: 'ongoing' | 'upcoming' | 'completed';
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  category: string;
  updatedAt: string;
}

export interface OpenLabSlot {
  id: string;
  labId: number;
  day: string; // e.g. 'Monday', 'Tuesday'
  startTime: string; // e.g. '08:00'
  endTime: string;   // e.g. '17:00'
}

export interface SALabPermission {
  saId: string;
  labIds: number[];
}

export interface LabVisit {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  programCode?: string;
  labId: number;
  enteredAt: string; // ISO timestamp
  leftAt: string | null;
  duration: number | null; // minutes
}

export interface SAAssignment {
  id: string;
  saId: string;
  saName: string;
  labIds: number[];
  assignedBy: string;
  assignedAt: string;
  isActive: boolean;
}

export interface SAAssignmentHistory {
  id: string;
  saId: string;
  saName: string;
  labIds: number[];
  action: string;
  changedBy: string;
  changedAt: string;
}

export interface TeacherLabReport {
  id: string;
  teacherId: string;
  teacherName: string;
  labId: number;
  labName: string;
  title: string;
  description: string;
  saId: string | null;
  saName: string | null;
  submittedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'resolved';
  isRead: boolean;
  relatedTicketId: string | null;
  createdAt: string;
}

export type SADutyType = 'DUTY' | 'OJT';

export interface SASchedule {
  id: string;
  saId: string;
  saName: string;
  day: string; // e.g. MTH (Monday/Thursday), TF (Tuesday/Friday), WEDNESDAY, SAT
  timeSlot: string; // e.g. 7:00-9:00
  type: SADutyType;
  details?: string; // Optional context like "CS 380 UNTIL 11:30 AM"
}

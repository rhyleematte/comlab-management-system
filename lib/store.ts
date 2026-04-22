import { create } from 'zustand';
import {
  User, Equipment, Booking, Ticket, SoftwareRequest, Report, Lab, Schedule, SystemSetting,
  OpenLabSlot, SALabPermission, LabVisit, SAAssignment, SAAssignmentHistory, TeacherLabReport, AppNotification,
  BookingStatus, LabBookingStatus, TicketStatus, EquipmentStatus, SoftwareRequestStatus, SASchedule, Program, LabBooking
} from './types';
import { supabase } from './supabase';

// ── Helper: generate unique IDs (fallback) ──
const uid = () => crypto.randomUUID?.() || `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;

// ── Store Interface ──
export interface AppState {
  // Data
  users: User[];
  equipment: Equipment[];
  bookings: Booking[];
  tickets: Ticket[];
  softwareRequests: SoftwareRequest[];
  reports: Report[];
  labs: Lab[];
  schedules: Schedule[];
  settings: SystemSetting[];
  openLabSlots: OpenLabSlot[];
  saLabPermissions: SALabPermission[];
  labVisits: LabVisit[];
  saAssignments: SAAssignment[];
  saAssignmentHistory: SAAssignmentHistory[];
  teacherLabReports: TeacherLabReport[];
  notifications: AppNotification[];
  saSchedules: SASchedule[];
  programs: Program[];
  labBookings: LabBooking[];

  // Loading & Init
  isLoading: boolean;
  initialized: boolean;
  setLoading: (v: boolean) => void;
  initializeStore: () => Promise<void>;

  // ── User Mutations ──
  addUser: (u: Omit<User, 'id'>) => Promise<string>;
  updateUser: (id: string, data: Partial<User>) => void;
  deleteUser: (id: string) => Promise<void>;

  // ── Equipment Mutations ──
  addEquipment: (e: Omit<Equipment, 'id'>) => Promise<string>;
  updateEquipment: (id: string, data: Partial<Equipment>) => void;
  deleteEquipment: (id: string) => void;
  archiveEquipment: (id: string) => void;



  // ── SA Lab Override ──
  setLabOverride: (labId: string, override: boolean | null) => void;

  // ── Booking Mutations ──
  createBooking: (userId: string, equipmentId: string, dueDate: string, extraArgs?: {
    labName?: string; teacherId?: string; teacherName?: string;
    timeSlot?: string; subjectName?: string; classValidated?: boolean;
    borrowerName?: string; borrowerSchoolId?: string; borrowerRole?: 'student' | 'teacher';
    quantity?: number; section?: string;
  }) => Promise<string>;
  updateBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  fetchBookings: () => Promise<void>;

  // ── Ticket Mutations ──
  fetchTickets: () => Promise<void>;
  createTicket: (ticket: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateTicketStatus: (id: string, status: TicketStatus) => Promise<void>;

  // ── Software Request Mutations ──
  createSoftwareRequest: (req: Omit<SoftwareRequest, 'id' | 'createdAt'>) => Promise<string>;
  updateSoftwareRequestStatus: (id: string, status: SoftwareRequestStatus) => Promise<void>;

  // ── Report Mutations ──
  createReport: (report: Omit<Report, 'id' | 'createdAt'>) => Promise<string>;

  // ── Lab Mutations ──
  updateLab: (id: string, data: Partial<Lab>) => void;

  // ── Schedule Mutations ──
  addSchedule: (s: Omit<Schedule, 'id'>) => Promise<string>;
  updateSchedule: (id: string, data: Partial<Schedule>) => void;
  deleteSchedule: (id: string) => Promise<void>;

  // ── Settings Mutations ──
  updateSetting: (id: string, value: string) => Promise<void>;

  // ── Open Lab Slots ──
  addOpenLabSlot: (slot: Omit<OpenLabSlot, 'id'>) => string;
  updateOpenLabSlot: (id: string, data: Partial<OpenLabSlot>) => void;
  deleteOpenLabSlot: (id: string) => void;

  // ── SA Lab Permissions ──
  updateSALabPermission: (saId: string, labIds: number[]) => void;

  // ── Lab Visits ──
  enterLab: (userId: string, userName: string, userRole: string, labId: number, programCode?: string) => string;
  leaveLab: (visitId: string) => void;
  getActiveVisit: (userId: string, labId: number) => LabVisit | undefined;

  // ── SA Assignments ──
  assignSA: (saId: string, saName: string, labIds: number[], adminId: string) => Promise<void>;
  removeSAAssignment: (saId: string, adminId: string) => Promise<void>;
  getSAForLab: (labId: number) => SAAssignment | undefined;

  // ── Teacher Lab Reports Mutations ──
  submitTeacherLabReport: (report: Omit<TeacherLabReport, 'id' | 'submittedAt' | 'saId' | 'saName'>) => Promise<string>;

  // ── Program Mutations ──
  addProgram: (p: Omit<Program, 'id' | 'createdAt' | 'updatedAt'>) => void;
  deleteProgram: (id: string) => void;

  // ── SA Schedule Mutations ──
  addSASchedule: (entry: Omit<SASchedule, 'id'>) => void;
  updateSASchedule: (id: string, data: Partial<SASchedule>) => void;
  deleteSASchedule: (id: string) => void;

  // ── Notifications ──
  createNotification: (userId: string, title: string, message: string, type: string, relatedTicketId?: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: (userId: string) => Promise<void>;

  // ── Lab Room Bookings ──
  createLabBooking: (data: Omit<LabBooking, 'id' | 'createdAt'>) => Promise<string>;
  updateLabBookingStatus: (id: string, status: LabBookingStatus) => Promise<void>;
  fetchLabBookings: () => Promise<void>;
}

// ── Mapper helpers: DB row → App type ──
function mapProfile(row: any): User {
  return {
    id: row.id,
    name: `${row.full_name} ${row.last_name}`,
    email: row.school_id + '@fsuu.edu',
    role: row.role,
    schoolId: row.school_id,
    birthday: row.birthday ? row.birthday.replace(/-/g, '').slice(4) + row.birthday.replace(/-/g, '').slice(0, 4) : '',
  };
}

function mapInventory(row: any): Equipment {
  return {
    id: row.id,
    name: row.name,
    category: row.description || 'General',
    status: row.status === 'loaned' ? 'in-use' : row.status as EquipmentStatus,
    assignedTo: null,
    lab: '',
    quantity: row.quantity ?? 1,
    quantityAvailable: row.quantity_available ?? (row.status === 'available' ? (row.quantity ?? 1) : 0),
    imageUrl: row.image_url || undefined,
    archived: row.archived ?? false,
  };
}

function mapLab(row: any): Lab {
  return {
    id: String(row.id),
    name: `Computer Lab ${row.id}`,
    location: '',
    totalUnits: row.capacity || 40,
    occupiedUnits: 0,
    status: row.status === 'in_use' ? 'occupied' : row.status === 'maintenance' ? 'maintenance' : 'available',
    overrideOpen: row.override_open ?? null,
  };
}

function mapTicket(row: any): Ticket {
  return {
    id: row.id,
    userId: row.user_id || row.reported_by,
    type: row.type || 'incident',
    title: row.title || row.item_name,
    description: row.description,
    imageUrl: row.image_url || undefined,
    status: row.status,
    priority: row.priority || 'medium',
    lab: row.lab || row.laboratory_id?.toString() || 'Unknown',
    createdAt: row.created_at?.split('T')[0] || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function mapSoftwareRequest(row: any): SoftwareRequest {
  return {
    id: row.id,
    teacherId: row.teacher_id,
    softwareName: row.software_name,
    lab: row.lab || '',
    status: row.status,
    createdAt: row.created_at?.split('T')[0] || '',
  };
}

function mapReport(row: any): Report {
  return {
    id: row.id,
    teacherId: row.reported_by,
    title: row.title,
    description: row.details?.description || '',
    createdAt: row.created_at?.split('T')[0] || '',
  };
}

function mapSchedule(row: any): Schedule {
  return {
    id: row.id,
    teacherId: row.teacher_id,
    subject: row.subject,
    time: row.time_slot,
    lab: row.lab || '',
    day: row.day || '',
    status: row.status,
  };
}

function mapSetting(row: any): SystemSetting {
  return {
    id: row.id,
    key: row.key,
    value: row.value,
    category: row.category,
    updatedAt: row.updated_at?.split('T')[0] || '',
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  // ── Initial Data (empty until initializeStore is called) ──
  users: [],
  equipment: [],
  bookings: [],
  tickets: [],
  softwareRequests: [],
  reports: [],
  labs: [],
  schedules: [],
  settings: [],
  openLabSlots: [],
  saLabPermissions: [],
  labVisits: [],
  saAssignments: [],
  saAssignmentHistory: [],
  teacherLabReports: [],
  notifications: [],
  saSchedules: [],
  programs: [],
  labBookings: [],
  isLoading: false,
  initialized: false,

  fetchBookings: async () => {
    const { data } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (!data) return;
    set({
      bookings: data.map((r: any): Booking => ({
        id: r.id,
        userId: r.user_id,
        equipmentId: r.equipment_id || '',
        status: r.status,
        dueDate: r.due_date,
        createdAt: r.created_at?.split('T')[0] || '',
        borrowerName: r.borrower_name || undefined,
        borrowerSchoolId: r.borrower_school_id || undefined,
        borrowerRole: r.borrower_role || 'student',
        labName: r.lab_name || undefined,
        teacherId: r.teacher_id || undefined,
        teacherName: r.teacher_name || undefined,
        timeSlot: r.time_slot || undefined,
        subjectName: r.subject_name || undefined,
        classValidated: r.class_validated ?? false,
        quantity: r.quantity ?? 1,
        section: r.section || undefined,
        equipmentName: r.equipment_name || undefined,
      }))
    });
  },

  fetchTickets: async () => {
    const { data } = await supabase.from('tickets').select('*').order('created_at', { ascending: false });
    if (!data) return;
    set({
      tickets: data.map((r: any): Ticket => ({
        id: r.id, userId: r.user_id || r.profile_id,
        type: r.type || 'incident', title: r.title, description: r.description,
        status: r.status || 'open', priority: r.priority || 'medium',
        lab: r.lab || '', createdAt: r.created_at?.split('T')[0] || '',
        updatedAt: r.updated_at?.split('T')[0] || '',
      }))
    });
  },

  createNotification: async (userId, title, message, type, relatedTicketId) => {
    const id = uid();
    const createdAt = new Date().toISOString();
    const { error } = await supabase.from('notifications').insert({
      id, user_id: userId, title, message, type, is_read: false,
      related_ticket_id: relatedTicketId || null, created_at: createdAt,
    });
    if (!error) {
      set((s) => ({
        notifications: [{ id, userId, title, message, type: type as any, isRead: false, relatedTicketId: relatedTicketId || null, createdAt }, ...s.notifications],
      }));
    }
  },
  markNotificationRead: async (id) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    set((s) => ({ notifications: s.notifications.map((n) => n.id === id ? { ...n, isRead: true } : n) }));
  },
  markAllNotificationsRead: async (userId) => {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    set((s) => ({ notifications: s.notifications.map((n) => n.userId === userId ? { ...n, isRead: true } : n) }));
  },

  setLoading: (v) => set({ isLoading: v }),

  // ── Initialize: pull everything from Supabase ──
  initializeStore: async () => {
    if (get().initialized) return;
    set({ isLoading: true });
    try {
      const [
        profilesRes,
        inventoryRes,
        labsRes,
        ticketsRes,
        swRes,
        reportsRes,
        schedulesRes,
        settingsRes,
        labVisitsRes,
        openLabSlotsRes,
        saLabPermsRes,
        saAssignRes,
        saHistoryRes,
        teacherReportsRes,
        notificationsRes,
        programsRes,
        labBookingsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('inventory').select('*'),
        supabase.from('laboratories').select('*').order('id'),
        supabase.from('tickets').select('*').order('created_at', { ascending: false }),
        supabase.from('software_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('lab_reports').select('*').order('created_at', { ascending: false }),
        supabase.from('class_schedules').select('*'),
        supabase.from('system_settings').select('*'),
        supabase.from('lab_visits').select('*').order('entered_at', { ascending: false }),
        supabase.from('open_lab_slots').select('*'),
        supabase.from('sa_lab_permissions').select('*'),
        supabase.from('sa_assignments').select('*').eq('is_active', true),
        supabase.from('sa_assignment_history').select('*').order('changed_at', { ascending: false }),
        supabase.from('teacher_lab_reports').select('*').order('submitted_at', { ascending: false }),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }),
        supabase.from('programs').select('*'),
        supabase.from('lab_bookings').select('*').order('created_at', { ascending: false }),
      ]);

      const dbUsers = (profilesRes.data || []).map(mapProfile);

      // Seed default programs to Supabase if the table is empty
      const SEED_PROGRAMS = [
        { code: 'CS', name: 'Computer Science' },
        { code: 'ACC', name: 'Accountancy' },
        { code: 'TE', name: 'Teacher Education' },
        { code: 'CRIM', name: 'Criminology' },
        { code: 'BSIT', name: 'Information Technology' },
        { code: 'ENG', name: 'Engineering' },
        { code: 'NURS', name: 'Nursing' },
        { code: 'ARCH', name: 'Architecture' },
        { code: 'EDUC', name: 'Education' },
      ];

      // Fallback demo accounts so login always works, even with an empty DB
      const DEMO_USERS: User[] = [
        { id: '11111111-1111-1111-1111-111111111111', name: 'John Doe', email: 'john@fsuu.edu', role: 'student', schoolId: '2021-0452', birthday: '01152003' },
        { id: '22222222-2222-2222-2222-222222222222', name: 'Maria Santos', email: 'maria@fsuu.edu', role: 'student', schoolId: '2022-0101', birthday: '03221004' },
        { id: '33333333-3333-3333-3333-333333333333', name: 'Dr. Jane Doe', email: 'jane@fsuu.edu', role: 'teacher', schoolId: '2015-0010', birthday: '06101980' },
        { id: '44444444-4444-4444-4444-444444444444', name: 'Prof. Arts', email: 'arts@fsuu.edu', role: 'teacher', schoolId: '2014-0005', birthday: '09051975' },
        { id: '55-laurence', name: 'Laurence', email: 'laurence@fsuu.edu', role: 'sa', schoolId: '2020-0301', birthday: '01012000' },
        { id: '55-michael', name: 'Michael', email: 'michael@fsuu.edu', role: 'sa', schoolId: '2020-0302', birthday: '01012000' },
        { id: '55-keziah', name: 'Keziah', email: 'keziah@fsuu.edu', role: 'sa', schoolId: '2020-0303', birthday: '01012000' },
        { id: '55-iver', name: 'Iver', email: 'iver@fsuu.edu', role: 'sa', schoolId: '2020-0304', birthday: '01012000' },
        { id: '55-donnel', name: 'Donnel', email: 'donnel@fsuu.edu', role: 'sa', schoolId: '2020-0305', birthday: '01012000' },
        { id: '66666666-6666-6666-6666-666666666666', name: 'Admin User', email: 'admin@fsuu.edu', role: 'admin', schoolId: 'ADMIN-001', birthday: '01011990' },
      ];

      // Merge: DB users first, then add demo users whose schoolId doesn't overlap
      const existingIds = new Set(dbUsers.map((u) => u.schoolId));
      const fallbackUsers = DEMO_USERS.filter((d) => !existingIds.has(d.schoolId));
      const allUsers = [...dbUsers, ...fallbackUsers];

      // ── Real Class Schedule Data (2nd Semester S.Y. 2025-2026) ──
      const DEMO_SCHEDULES: Schedule[] = [
        // ── MONDAY / THURSDAY ──
        // Lab 1
        { id: 'cs-mth-1', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 250', section: 'IT-21', time: '07:30 AM - 09:00 AM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-2', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 380', section: 'IT-31', time: '09:00 AM - 10:30 AM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-3', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'PPEC 101', section: 'PPEC-11', time: '10:30 AM - 12:00 PM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-4', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IT 281', section: 'IT-22', time: '01:00 PM - 02:30 PM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-5', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'COMP 101', section: 'CS-11', time: '02:30 PM - 04:00 PM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-6', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'GE 119', section: 'GE-11', time: '04:00 PM - 05:30 PM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-7', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'NCM 221 LAB', section: 'NCM-21', time: '05:30 PM - 07:00 PM', lab: 'Lab 1', day: 'MTH', status: 'upcoming' },
        // Lab 2
        { id: 'cs-mth-8', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'CS 380', section: 'CS-31', time: '07:30 AM - 09:00 AM', lab: 'Lab 2', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-9', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'CS 380', section: 'CS-32', time: '09:00 AM - 10:30 AM', lab: 'Lab 2', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-10', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'GE 112', section: 'GE-21', time: '10:30 AM - 12:00 PM', lab: 'Lab 2', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-11', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IT 283', section: 'IT-23', time: '01:00 PM - 02:30 PM', lab: 'Lab 2', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-12', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'COMP 201', section: 'CS-21', time: '02:30 PM - 04:00 PM', lab: 'Lab 2', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-13', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'BES 101', section: 'BES-11', time: '04:00 PM - 05:30 PM', lab: 'Lab 2', day: 'MTH', status: 'upcoming' },
        // Lab 3 (Open Lab — fewer classes)
        { id: 'cs-mth-14', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 250', section: 'IT-25', time: '07:30 AM - 09:00 AM', lab: 'Lab 3', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-15', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 250', section: 'IT-26', time: '09:00 AM - 10:30 AM', lab: 'Lab 3', day: 'MTH', status: 'upcoming' },
        // Lab 4
        { id: 'cs-mth-16', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'CS 382 EL2', section: 'CS-31', time: '04:00 PM - 05:30 PM', lab: 'Lab 4', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-17', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'DS 382', section: 'DS-31', time: '05:30 PM - 07:00 PM', lab: 'Lab 4', day: 'MTH', status: 'upcoming' },
        // Lab 5
        { id: 'cs-mth-18', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 381', section: 'IT-31', time: '01:00 PM - 02:30 PM', lab: 'Lab 5', day: 'MTH', status: 'upcoming' },
        { id: 'cs-mth-19', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IT 383 EL4', section: 'IT-31', time: '04:00 PM - 05:30 PM', lab: 'Lab 5', day: 'MTH', status: 'upcoming' },
        // Lab 6
        { id: 'cs-mth-20', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'NCM 221 LAB', section: 'NCM-22', time: '05:30 PM - 07:00 PM', lab: 'Lab 6', day: 'MTH', status: 'upcoming' },
        // Lab 7
        { id: 'cs-mth-21', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'GE 114', section: 'GE-31', time: '10:30 AM - 12:00 PM', lab: 'Lab 7', day: 'MTH', status: 'upcoming' },

        // ── TUESDAY / FRIDAY ──
        // Lab 1
        { id: 'cs-tf-1', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 250', section: 'IT-23', time: '07:30 AM - 09:00 AM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-2', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'GE 119', section: 'GE-12', time: '09:00 AM - 10:30 AM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-3', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'GE 119', section: 'GE-13', time: '10:30 AM - 12:00 PM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-4', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'PPEC 102', section: 'PPEC-12', time: '01:00 PM - 02:30 PM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-5', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'COMP 102', section: 'IT-11', time: '02:30 PM - 04:00 PM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-6', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'GE 119', section: 'GE-14', time: '04:00 PM - 05:30 PM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-7', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'NCM 221 LAB', section: 'NCM-23', time: '05:30 PM - 07:00 PM', lab: 'Lab 1', day: 'TF', status: 'upcoming' },
        // Lab 2
        { id: 'cs-tf-8', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'EMC 101', section: 'EMC-11', time: '07:30 AM - 09:00 AM', lab: 'Lab 2', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-9', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'TPC 101', section: 'TPC-11', time: '09:00 AM - 10:30 AM', lab: 'Lab 2', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-10', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'CS 283', section: 'CS-22', time: '10:30 AM - 12:00 PM', lab: 'Lab 2', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-11', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'GE 119', section: 'GE-15', time: '01:00 PM - 02:30 PM', lab: 'Lab 2', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-12', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IT 280', section: 'IT-24', time: '02:30 PM - 04:00 PM', lab: 'Lab 2', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-13', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'BES 102', section: 'BES-12', time: '04:00 PM - 05:30 PM', lab: 'Lab 2', day: 'TF', status: 'upcoming' },
        // Lab 3
        { id: 'cs-tf-14', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IT 380', section: 'IT-32', time: '09:00 AM - 10:30 AM', lab: 'Lab 3', day: 'TF', status: 'upcoming' },
        // Lab 4
        { id: 'cs-tf-15', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IC-RES 130', section: 'IC-11', time: '09:00 AM - 10:30 AM', lab: 'Lab 4', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-16', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'CS 381', section: 'CS-31', time: '01:00 PM - 02:30 PM', lab: 'Lab 4', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-17', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'DS 383', section: 'DS-32', time: '02:30 PM - 04:00 PM', lab: 'Lab 4', day: 'TF', status: 'upcoming' },
        // Lab 5
        { id: 'cs-tf-18', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IT 480', section: 'IT-41', time: '02:30 PM - 04:00 PM', lab: 'Lab 5', day: 'TF', status: 'upcoming' },
        { id: 'cs-tf-19', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'IC-RES 130', section: 'IC-12', time: '01:00 PM - 02:30 PM', lab: 'Lab 5', day: 'TF', status: 'upcoming' },
        // Lab 6
        { id: 'cs-tf-20', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'NCM 221 LAB', section: 'NCM-24', time: '05:30 PM - 07:00 PM', lab: 'Lab 6', day: 'TF', status: 'upcoming' },

        // ── WEDNESDAY ──
        // Lab 1
        { id: 'cs-wed-1', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'PSY 107', section: 'PSY-11', time: '09:00 AM - 10:30 AM', lab: 'Lab 1', day: 'WED', status: 'upcoming' },
        { id: 'cs-wed-2', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'EM 101', section: 'EM-11', time: '01:00 PM - 02:30 PM', lab: 'Lab 1', day: 'WED', status: 'upcoming' },
        { id: 'cs-wed-3', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'EP 120', section: 'EP-11', time: '02:30 PM - 04:00 PM', lab: 'Lab 1', day: 'WED', status: 'upcoming' },
        { id: 'cs-wed-4', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'NCM 221 LAB', section: 'NCM-25', time: '04:00 PM - 05:30 PM', lab: 'Lab 1', day: 'WED', status: 'upcoming' },
        { id: 'cs-wed-5', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'PPEC 103', section: 'PPEC-13', time: '05:30 PM - 07:00 PM', lab: 'Lab 1', day: 'WED', status: 'upcoming' },
        // Lab 2
        { id: 'cs-wed-6', teacherId: '44444444-4444-4444-4444-444444444444', subject: 'IT 250', section: 'IT-27', time: '09:00 AM - 10:30 AM', lab: 'Lab 2', day: 'WED', status: 'upcoming' },
        { id: 'cs-wed-7', teacherId: '33333333-3333-3333-3333-333333333333', subject: 'PPEC 104', section: 'PPEC-14', time: '05:30 PM - 07:00 PM', lab: 'Lab 2', day: 'WED', status: 'upcoming' },

        // ── SATURDAY ──
        // Lab 1
        { id: 'cs-sat-1', teacherId: '33333333-3333-3333-3333-333333333333', subject: '1st Cycle - Skills Lab', section: 'SKILL-11', time: '08:00 AM - 10:00 AM', lab: 'Lab 1', day: 'SAT', status: 'upcoming' },
        { id: 'cs-sat-2', teacherId: '44444444-4444-4444-4444-444444444444', subject: '1st Cycle - MAAC', section: 'MAAC-11', time: '10:00 AM - 12:00 PM', lab: 'Lab 1', day: 'SAT', status: 'upcoming' },
        { id: 'cs-sat-3', teacherId: '33333333-3333-3333-3333-333333333333', subject: '2nd Cycle - Theory/Nursing', section: 'NURS-21', time: '01:00 PM - 03:00 PM', lab: 'Lab 1', day: 'SAT', status: 'upcoming' },
        { id: 'cs-sat-4', teacherId: '44444444-4444-4444-4444-444444444444', subject: '2nd Cycle - Continuation', section: 'NURS-22', time: '03:00 PM - 05:00 PM', lab: 'Lab 1', day: 'SAT', status: 'upcoming' },
        // Lab 2
        { id: 'cs-sat-5', teacherId: '44444444-4444-4444-4444-444444444444', subject: '1st Cycle - Skills Lab', section: 'SKILL-12', time: '08:00 AM - 10:00 AM', lab: 'Lab 2', day: 'SAT', status: 'upcoming' },
        { id: 'cs-sat-6', teacherId: '33333333-3333-3333-3333-333333333333', subject: '1st Cycle - MAAC', section: 'MAAC-12', time: '10:00 AM - 12:00 PM', lab: 'Lab 2', day: 'SAT', status: 'upcoming' },
        { id: 'cs-sat-7', teacherId: '44444444-4444-4444-4444-444444444444', subject: '2nd Cycle - Theory/Nursing', section: 'NURS-23', time: '01:00 PM - 03:00 PM', lab: 'Lab 2', day: 'SAT', status: 'upcoming' },
        { id: 'cs-sat-8', teacherId: '33333333-3333-3333-3333-333333333333', subject: '2nd Cycle - Continuation', section: 'NURS-24', time: '03:00 PM - 05:00 PM', lab: 'Lab 2', day: 'SAT', status: 'upcoming' },
      ];
      const dbSchedules = (schedulesRes.data || []).map(mapSchedule);
      const mainSchedules = dbSchedules.length > 0 ? dbSchedules : DEMO_SCHEDULES;

      // Setup Fallback Labs
      const DEMO_LABS: Lab[] = [
        { id: '1', name: 'Simulation Laboratory', location: 'CB 218', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '2', name: 'MAC Laboratory', location: 'CB 219', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '3', name: 'Open Laboratory', location: 'CB 220', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '4', name: 'ComLab 4', location: 'CB 221', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '5', name: 'ComLab 5', location: 'CB 224', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '6', name: 'ComLab 6', location: 'CB 225', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '7', name: 'ComLab 7', location: 'CB 226', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '8', name: 'ComLab 8', location: 'CB 227', totalUnits: 40, occupiedUnits: 0, status: 'available' },
        { id: '9', name: 'Animation Laboratory', location: 'CB 217', totalUnits: 40, occupiedUnits: 0, status: 'available' },
      ];
      const dbLabs = (labsRes.data || []).map(mapLab);
      const mainLabs = dbLabs.length > 0 ? dbLabs : DEMO_LABS;

      // Setup Fallback Equipment
      const DEMO_EQUIPMENT: Equipment[] = [
        { id: 'eq1', name: 'HDMI Cable (2m)', category: 'Cables', status: 'available', assignedTo: null, lab: '', quantity: 20, quantityAvailable: 18, archived: false },
        { id: 'eq2', name: 'System Unit Tower', category: 'Hardware', status: 'available', assignedTo: null, lab: '', quantity: 40, quantityAvailable: 38, archived: false },
        { id: 'eq3', name: 'Logitech Wireless Mouse', category: 'Peripherals', status: 'available', assignedTo: null, lab: '', quantity: 50, quantityAvailable: 45, archived: false },
        { id: 'eq4', name: 'Mechanical Keyboard RED', category: 'Peripherals', status: 'in-use', assignedTo: '11111111-1111-1111-1111-111111111111', lab: '', quantity: 10, quantityAvailable: 4, archived: false },
        { id: 'eq5', name: 'Epson Projector Remote', category: 'Hardware', status: 'available', assignedTo: null, lab: '', quantity: 5, quantityAvailable: 3, archived: false },
      ];
      const dbEquip = (inventoryRes.data || []).map(mapInventory);
      const mainEquip = dbEquip.length > 0 ? dbEquip : DEMO_EQUIPMENT;

      // ── Real SA Duty Schedule Data ──
      const DEMO_SA_SCHEDULES: SASchedule[] = [
        // ── MONDAY / THURSDAY ──
        { id: 'sa1', saId: '55-laurence', saName: 'Laurence', day: 'MTH', timeSlot: '7:00 AM - 4:30 PM', type: 'OJT' },
        { id: 'sa2', saId: '55-laurence', saName: 'Laurence', day: 'MTH', timeSlot: '6:00 PM - 7:30 PM', type: 'DUTY' },
        { id: 'sa3', saId: '55-michael', saName: 'Michael', day: 'MTH', timeSlot: '7:00 AM - 9:00 AM', type: 'DUTY' },
        { id: 'sa4', saId: '55-michael', saName: 'Michael', day: 'MTH', timeSlot: '9:00 AM - 4:30 PM', type: 'OJT' },
        { id: 'sa5', saId: '55-michael', saName: 'Michael', day: 'MTH', timeSlot: '6:00 PM - 9:00 PM', type: 'DUTY' },
        { id: 'sa6', saId: '55-keziah', saName: 'Keziah', day: 'MTH', timeSlot: '7:00 AM - 4:30 PM', type: 'OJT' },
        { id: 'sa7', saId: '55-keziah', saName: 'Keziah', day: 'MTH', timeSlot: '3:00 PM - 8:00 PM', type: 'DUTY' },
        { id: 'sa8', saId: '55-iver', saName: 'Iver', day: 'MTH', timeSlot: '9:00 AM - 11:30 AM', type: 'OJT', details: 'CS 380' },
        { id: 'sa9', saId: '55-iver', saName: 'Iver', day: 'MTH', timeSlot: '11:30 AM - 3:00 PM', type: 'DUTY' },
        { id: 'sa10', saId: '55-iver', saName: 'Iver', day: 'MTH', timeSlot: '4:30 PM - 6:00 PM', type: 'OJT', details: 'CS 382-EL2' },
        { id: 'sa11', saId: '55-iver', saName: 'Iver', day: 'MTH', timeSlot: '6:00 PM - 7:30 PM', type: 'OJT', details: 'DS 382' },
        { id: 'sa12', saId: '55-donnel', saName: 'Donnel', day: 'MTH', timeSlot: '7:00 AM - 12:00 PM', type: 'DUTY' },
        { id: 'sa13', saId: '55-donnel', saName: 'Donnel', day: 'MTH', timeSlot: '12:00 PM - 3:00 PM', type: 'OJT', details: 'IT 381' },
        { id: 'sa14', saId: '55-donnel', saName: 'Donnel', day: 'MTH', timeSlot: '4:30 PM - 6:00 PM', type: 'OJT', details: 'IT 383-EL4' },

        // ── TUESDAY / FRIDAY ──
        { id: 'sa15', saId: '55-laurence', saName: 'Laurence', day: 'TF', timeSlot: '7:00 AM - 4:30 PM', type: 'OJT', details: 'OJT (Tuesday)' },
        { id: 'sa16', saId: '55-laurence', saName: 'Laurence', day: 'TF', timeSlot: '12:00 PM - 5:00 PM', type: 'DUTY', details: 'DUTY (Friday)' },
        { id: 'sa17', saId: '55-laurence', saName: 'Laurence', day: 'TF', timeSlot: '6:00 PM - 7:30 PM', type: 'DUTY', details: 'Tuesday only' },
        { id: 'sa18', saId: '55-michael', saName: 'Michael', day: 'TF', timeSlot: '7:00 AM - 9:00 AM', type: 'DUTY' },
        { id: 'sa19', saId: '55-michael', saName: 'Michael', day: 'TF', timeSlot: '9:00 AM - 4:30 PM', type: 'OJT' },
        { id: 'sa20', saId: '55-michael', saName: 'Michael', day: 'TF', timeSlot: '6:00 PM - 9:00 PM', type: 'DUTY' },
        { id: 'sa21', saId: '55-keziah', saName: 'Keziah', day: 'TF', timeSlot: '7:00 AM - 3:00 PM', type: 'OJT' },
        { id: 'sa22', saId: '55-keziah', saName: 'Keziah', day: 'TF', timeSlot: '3:00 PM - 4:30 PM', type: 'OJT', details: 'IT 480' },
        { id: 'sa23', saId: '55-keziah', saName: 'Keziah', day: 'TF', timeSlot: '3:00 PM - 8:00 PM', type: 'DUTY', details: 'Tuesday' },
        { id: 'sa24', saId: '55-keziah', saName: 'Keziah', day: 'TF', timeSlot: '4:00 PM - 9:00 PM', type: 'DUTY', details: 'Friday' },
        { id: 'sa25', saId: '55-iver', saName: 'Iver', day: 'TF', timeSlot: '7:00 AM - 9:00 AM', type: 'DUTY' },
        { id: 'sa26', saId: '55-iver', saName: 'Iver', day: 'TF', timeSlot: '9:00 AM - 10:30 AM', type: 'OJT', details: 'IC-RES 130' },
        { id: 'sa27', saId: '55-iver', saName: 'Iver', day: 'TF', timeSlot: '10:30 AM - 12:00 PM', type: 'DUTY' },
        { id: 'sa28', saId: '55-iver', saName: 'Iver', day: 'TF', timeSlot: '1:30 PM - 3:00 PM', type: 'OJT', details: 'CS 381' },
        { id: 'sa29', saId: '55-iver', saName: 'Iver', day: 'TF', timeSlot: '3:00 PM - 4:30 PM', type: 'OJT', details: 'DS 383' },
        { id: 'sa30', saId: '55-donnel', saName: 'Donnel', day: 'TF', timeSlot: '9:00 AM - 10:30 AM', type: 'OJT', details: 'IT 380' },
        { id: 'sa31', saId: '55-donnel', saName: 'Donnel', day: 'TF', timeSlot: '11:30 AM - 1:30 PM', type: 'DUTY' },
        { id: 'sa32', saId: '55-donnel', saName: 'Donnel', day: 'TF', timeSlot: '1:30 PM - 3:00 PM', type: 'OJT', details: 'IC-RES 130' },
        { id: 'sa33', saId: '55-donnel', saName: 'Donnel', day: 'TF', timeSlot: '3:00 PM - 6:00 PM', type: 'DUTY' },

        // ── WEDNESDAY ──
        { id: 'sa34', saId: '55-laurence', saName: 'Laurence', day: 'WEDNESDAY', timeSlot: '8:00 AM - 4:30 PM', type: 'OJT' },
        { id: 'sa35', saId: '55-laurence', saName: 'Laurence', day: 'WEDNESDAY', timeSlot: '4:30 PM - 6:00 PM', type: 'DUTY' },
        { id: 'sa36', saId: '55-michael', saName: 'Michael', day: 'WEDNESDAY', timeSlot: '8:00 AM - 9:00 AM', type: 'DUTY' },
        { id: 'sa37', saId: '55-michael', saName: 'Michael', day: 'WEDNESDAY', timeSlot: '9:00 AM - 4:30 PM', type: 'OJT' },
        { id: 'sa38', saId: '55-michael', saName: 'Michael', day: 'WEDNESDAY', timeSlot: '6:00 PM - 9:00 PM', type: 'DUTY' },
        { id: 'sa39', saId: '55-keziah', saName: 'Keziah', day: 'WEDNESDAY', timeSlot: '9:00 AM - 3:00 PM', type: 'OJT' },
        { id: 'sa40', saId: '55-keziah', saName: 'Keziah', day: 'WEDNESDAY', timeSlot: '3:00 PM - 8:00 PM', type: 'DUTY' },
        { id: 'sa41', saId: '55-iver', saName: 'Iver', day: 'WEDNESDAY', timeSlot: '8:00 AM - 1:00 PM', type: 'DUTY' },
        { id: 'sa42', saId: '55-donnel', saName: 'Donnel', day: 'WEDNESDAY', timeSlot: '10:00 AM - 3:00 PM', type: 'DUTY' },

        // ── SATURDAY ──
        { id: 'sa43', saId: '55-laurence', saName: 'Laurence', day: 'SAT', timeSlot: '8:00 AM - 12:00 PM', type: 'OJT' },
        { id: 'sa44', saId: '55-laurence', saName: 'Laurence', day: 'SAT', timeSlot: '12:00 PM - 5:00 PM', type: 'DUTY' },
        { id: 'sa45', saId: '55-michael', saName: 'Michael', day: 'SAT', timeSlot: '8:00 AM - 5:00 PM', type: 'DUTY' },
        { id: 'sa46', saId: '55-keziah', saName: 'Keziah', day: 'SAT', timeSlot: '8:00 AM - 5:00 PM', type: 'DUTY' },
        { id: 'sa47', saId: '55-iver', saName: 'Iver', day: 'SAT', timeSlot: '8:00 AM - 5:00 PM', type: 'DUTY' },
        { id: 'sa48', saId: '55-donnel', saName: 'Donnel', day: 'SAT', timeSlot: '8:00 AM - 5:00 PM', type: 'DUTY' },
      ];

      // Setup Tickets (Lost & Found)
      const DEMO_TICKETS: Ticket[] = [
        { id: 't1', userId: '55-laurence', type: 'lost-item', title: 'Found Blue Flash Drive', description: 'A 32GB blue flash drive was found near workstation 12 in Lab 3. Please claim at the SA desk.', status: 'open', priority: 'low', lab: 'Lab 3', createdAt: new Date().toISOString().split('T')[0], updatedAt: new Date().toISOString() },
        { id: 't2', userId: '55-michael', type: 'lost-item', title: 'Lost Scientific Calculator', description: 'Student reported losing a Casio calculator in Lab 1 during the IT 280 class.', status: 'open', priority: 'medium', lab: 'Lab 1', createdAt: new Date().toISOString().split('T')[0], updatedAt: new Date().toISOString() },
      ];
      let dbPrograms: Program[] = (programsRes?.data || []).map((p: any) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      }));

      // If no programs exist in DB, seed the defaults now
      if (dbPrograms.length === 0) {
        const now = new Date().toISOString();
        const seedRows = SEED_PROGRAMS.map(p => ({ id: uid(), ...p, created_at: now, updated_at: now }));
        await supabase.from('programs').insert(seedRows);
        dbPrograms = seedRows.map(r => ({ id: r.id, code: r.code, name: r.name, createdAt: r.created_at, updatedAt: r.updated_at }));
      }

      const dbTickets = (ticketsRes.data || []).map(mapTicket);
      const mainTickets = dbTickets.length > 0 ? dbTickets : DEMO_TICKETS;

      // Map DB rows to app types
      const dbSlots: OpenLabSlot[] = (openLabSlotsRes.data || []).map((r: any) => ({
        id: r.id, labId: r.lab_id, day: r.day, startTime: r.start_time, endTime: r.end_time,
      }));
      const dbPerms: SALabPermission[] = (saLabPermsRes.data || []).map((r: any) => ({
        saId: r.sa_id, labIds: r.lab_ids || [],
      }));
      const dbVisits: LabVisit[] = (labVisitsRes.data || []).map((r: any) => ({
        id: r.id, userId: r.user_id, userName: r.user_name, userRole: r.user_role,
        labId: r.lab_id, enteredAt: r.entered_at, leftAt: r.left_at, duration: r.duration,
      }));
      const dbAssignments: SAAssignment[] = (saAssignRes.data || []).map((r: any) => ({
        id: r.id, saId: r.sa_id, saName: r.sa_name, labIds: r.lab_ids || [],
        assignedBy: r.assigned_by || '', assignedAt: r.assigned_at, isActive: r.is_active,
      }));
      const dbHistory: SAAssignmentHistory[] = (saHistoryRes.data || []).map((r: any) => ({
        id: r.id, saId: r.sa_id, saName: r.sa_name, labIds: r.lab_ids || [],
        action: r.action, changedBy: r.changed_by || '', changedAt: r.changed_at,
      }));
      const dbTeacherReports: TeacherLabReport[] = (teacherReportsRes.data || []).map((r: any) => ({
        id: r.id, teacherId: r.teacher_id, teacherName: r.teacher_name,
        labId: r.lab_id, labName: r.lab_name, title: r.title,
        description: r.description || '', saId: r.sa_id, saName: r.sa_name,
        submittedAt: r.submitted_at,
      }));
      const dbNotifications: AppNotification[] = (notificationsRes.data || []).map((r: any) => ({
        id: r.id, userId: r.user_id, title: r.title, message: r.message,
        type: r.type, isRead: r.is_read, relatedTicketId: r.related_ticket_id,
        createdAt: r.created_at,
      }));

      set({
        users: allUsers,
        equipment: mainEquip,
        labs: mainLabs,
        tickets: mainTickets,
        softwareRequests: (swRes.data || []).map(mapSoftwareRequest),
        reports: (reportsRes.data || []).map(mapReport),
        schedules: mainSchedules,
        settings: (settingsRes.data || []).map(mapSetting),
        bookings: (await supabase.from('bookings').select('*').order('created_at', { ascending: false })).data?.map((r: any): Booking => ({
          id: r.id, userId: r.user_id, equipmentId: r.equipment_id || '', status: r.status,
          dueDate: r.due_date, createdAt: r.created_at?.split('T')[0] || '',
          borrowerName: r.borrower_name || undefined, borrowerSchoolId: r.borrower_school_id || undefined,
          borrowerRole: r.borrower_role || 'student', labName: r.lab_name || undefined,
          teacherId: r.teacher_id || undefined, teacherName: r.teacher_name || undefined,
          timeSlot: r.time_slot || undefined, subjectName: r.subject_name || undefined,
          classValidated: r.class_validated ?? false, quantity: r.quantity ?? 1,
          section: r.section || undefined, equipmentName: r.equipment_name || undefined,
        })) || [],
        openLabSlots: dbSlots,
        saLabPermissions: dbPerms,
        labVisits: dbVisits,
        saAssignments: dbAssignments,
        saAssignmentHistory: dbHistory,
        teacherLabReports: dbTeacherReports,
        notifications: dbNotifications,
        saSchedules: DEMO_SA_SCHEDULES,
        programs: dbPrograms,
        labBookings: (labBookingsRes.data || []).map((r: any): LabBooking => ({
          id: r.id, userId: r.user_id, userName: r.user_name,
          programCode: r.program_code, courseName: r.course_name,
          labId: r.lab_id, labName: r.lab_name, purpose: r.purpose || '',
          bookingDate: r.booking_date, timeStart: r.time_start, timeEnd: r.time_end,
          status: r.status, createdAt: r.created_at,
        })),
        initialized: true,
        isLoading: false,
      });
    } catch (err) {
      console.error('Failed to initialize store from Supabase:', err);
      set({ isLoading: false });
    }
  },

  addProgram: (p) => {
    const id = uid();
    const now = new Date().toISOString();
    const newProg: Program = { ...p, id, createdAt: now, updatedAt: now };
    // Persist to Supabase
    supabase.from('programs').insert({ id, code: p.code, name: p.name, created_at: now, updated_at: now }).then();
    set((s) => ({ programs: [...s.programs, newProg] }));
  },
  deleteProgram: (id) => {
    supabase.from('programs').delete().eq('id', id).then();
    set((s) => ({ programs: s.programs.filter((p) => p.id !== id) }));
  },

  // ── SA Schedule CRUD ──
  addSASchedule: (entry) => {
    const id = uid();
    set((s) => ({ saSchedules: [...s.saSchedules, { ...entry, id }] }));
  },
  updateSASchedule: (id, data) => {
    set((s) => ({ saSchedules: s.saSchedules.map((e) => e.id === id ? { ...e, ...data } : e) }));
  },
  deleteSASchedule: (id) => {
    set((s) => ({ saSchedules: s.saSchedules.filter((e) => e.id !== id) }));
  },

  // ── Archive Equipment ──
  archiveEquipment: (id) => {
    supabase.from('inventory').update({ archived: true }).eq('id', id).then();
    set((s) => ({ equipment: s.equipment.map((e) => e.id === id ? { ...e, archived: true } : e) }));
  },

  // ── Lab Room Bookings ──
  createLabBooking: async (data) => {
    const id = uid();
    const now = new Date().toISOString();
    const { error } = await supabase.from('lab_bookings').insert({
      id, user_id: data.userId, user_name: data.userName,
      program_code: data.programCode, course_name: data.courseName,
      lab_id: data.labId, lab_name: data.labName, purpose: data.purpose,
      booking_date: data.bookingDate, time_start: data.timeStart, time_end: data.timeEnd,
      status: 'pending', created_at: now,
    });
    if (error) { console.error('Lab booking insert error:', error); return ''; }
    const newBooking: LabBooking = { ...data, id, status: 'pending', createdAt: now };
    set((s) => ({ labBookings: [newBooking, ...s.labBookings] }));
    return id;
  },
  updateLabBookingStatus: async (id, status) => {
    await supabase.from('lab_bookings').update({ status }).eq('id', id);
    set((s) => ({
      labBookings: s.labBookings.map((b) => b.id === id ? { ...b, status } : b),
    }));
  },

  fetchLabBookings: async () => {
    const { data, error } = await supabase.from('lab_bookings').select('*').order('created_at', { ascending: false });
    if (error) { console.error('[fetchLabBookings] error:', error); return; }
    set({
      labBookings: (data || []).map((r: any): LabBooking => ({
        id: r.id, userId: r.user_id, userName: r.user_name,
        programCode: r.program_code, courseName: r.course_name,
        labId: r.lab_id, labName: r.lab_name, purpose: r.purpose || '',
        bookingDate: r.booking_date, timeStart: r.time_start, timeEnd: r.time_end,
        status: r.status, createdAt: r.created_at,
      }))
    });
  },

  // ── SA Lab Override ──
  setLabOverride: (labId, override) => {
    supabase.from('laboratories').update({ override_open: override }).eq('id', labId).then();
    set((s) => ({
      labs: s.labs.map((l) => l.id === labId ? { ...l, overrideOpen: override } : l),
    }));
  },

  // ── User ──
  addUser: async (u) => {
    const { data, error } = await supabase.from('profiles').insert({
      school_id: u.schoolId,
      full_name: u.name.split(' ')[0],
      last_name: u.name.split(' ').slice(1).join(' ') || '',
      birthday: u.birthday
        ? `${u.birthday.slice(4)}-${u.birthday.slice(0, 2)}-${u.birthday.slice(2, 4)}`
        : '2000-01-01',
      role: u.role,
    }).select().single();

    if (error || !data) {
      console.error('Failed to create account:', error);
      return '';
    }

    const id = data.id;
    set((s) => ({ users: [...s.users, { ...u, id }] }));
    return id;
  },

  updateUser: async (id, data) => {
    const dbUpdate: any = {};
    if (data.name) { dbUpdate.full_name = data.name.split(' ')[0]; dbUpdate.last_name = data.name.split(' ').slice(1).join(' '); }
    if (data.role) dbUpdate.role = data.role;
    if (data.schoolId) dbUpdate.school_id = data.schoolId;
    if (data.birthday) dbUpdate.birthday = `${data.birthday.slice(4)}-${data.birthday.slice(0,2)}-${data.birthday.slice(2,4)}`;
    if (Object.keys(dbUpdate).length > 0) await supabase.from('profiles').update(dbUpdate).eq('id', id);
    set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...data } : u)) }));
  },

  deleteUser: async (id) => {
    await supabase.from('profiles').delete().eq('id', id);
    set((s) => ({
      users: s.users.filter((u) => u.id !== id),
      bookings: s.bookings.filter((b) => b.userId !== id),
      tickets: s.tickets.filter((t) => t.userId !== id),
    }));
  },

  // ── Equipment ──
  addEquipment: async (e) => {
    const { data } = await supabase.from('inventory').insert({
      name: e.name,
      description: e.category,
      serial_number: `SN-${Date.now()}`,
      status: e.status === 'in-use' ? 'loaned' : e.status,
      quantity: e.quantity ?? 1,
      quantity_available: e.quantityAvailable ?? e.quantity ?? 1,
      image_url: e.imageUrl || null,
      archived: false,
    }).select().single();

    const id = data?.id || uid();
    set((s) => ({ equipment: [...s.equipment, { ...e, id, archived: false }] }));
    return id;
  },

  updateEquipment: async (id, data) => {
    const dbUpdate: any = {};
    if (data.name) dbUpdate.name = data.name;
    if (data.category) dbUpdate.description = data.category;
    if (data.status) dbUpdate.status = data.status === 'in-use' ? 'loaned' : data.status;
    if (data.quantity !== undefined) dbUpdate.quantity = data.quantity;
    if (data.quantityAvailable !== undefined) dbUpdate.quantity_available = data.quantityAvailable;
    if (data.imageUrl !== undefined) dbUpdate.image_url = data.imageUrl;
    if (Object.keys(dbUpdate).length > 0) await supabase.from('inventory').update(dbUpdate).eq('id', id);
    set((s) => ({ equipment: s.equipment.map((e) => (e.id === id ? { ...e, ...data } : e)) }));
  },


  deleteEquipment: async (id) => {
    await supabase.from('inventory').delete().eq('id', id);
    set((s) => ({
      equipment: s.equipment.filter((e) => e.id !== id),
      bookings: s.bookings.filter((b) => b.equipmentId !== id),
    }));
  },

  // ── Bookings ──
  createBooking: async (userId, equipmentId, dueDate, extraArgs) => {
    const qty = extraArgs?.quantity ?? 1;
    const eq = get().equipment.find((e) => e.id === equipmentId);
    const eqName = eq?.name || 'Equipment';

    const { data, error } = await supabase.from('bookings').insert({
      user_id: userId,
      equipment_id: equipmentId,
      equipment_name: eqName,
      status: 'pending',
      due_date: dueDate,
      borrower_name: extraArgs?.borrowerName || null,
      borrower_school_id: extraArgs?.borrowerSchoolId || null,
      borrower_role: extraArgs?.borrowerRole || 'student',
      lab_name: extraArgs?.labName || null,
      teacher_id: extraArgs?.teacherId || null,
      teacher_name: extraArgs?.teacherName || null,
      time_slot: extraArgs?.timeSlot || null,
      subject_name: extraArgs?.subjectName || null,
      class_validated: extraArgs?.classValidated ?? false,
      quantity: qty,
      section: extraArgs?.section || null,
    }).select().single();

    if (error) {
      console.error('[createBooking] Supabase insert error:', error);
      // Still add to local state so the borrower sees their pending request,
      // but flag it so we know it didn’t persist
    }

    const id = data?.id || uid();
    const newBooking: Booking = {
      id, userId, equipmentId, status: 'pending', dueDate,
      createdAt: new Date().toISOString().split('T')[0],
      equipmentName: eqName,
      ...extraArgs, quantity: qty,
    };

    set((s) => ({ bookings: [newBooking, ...s.bookings] }));

    // ── Notifications ──
    const borrowerName = extraArgs?.borrowerName || 'A user';
    const schoolId = extraArgs?.borrowerSchoolId || '—';

    // Notify the borrower
    get().createNotification(
      userId,
      'Borrow Request Submitted ✅',
      `Your request for ${qty}x ${eqName} is pending SA approval. Present your ID (${schoolId}) to the SA on duty.`,
      'info'
    );

    // Notify all SA users
    const saUsers = get().users.filter((u) => u.role === 'sa');
    saUsers.forEach((sa) => {
      get().createNotification(
        sa.id,
        'New Equipment Borrow Request 📦',
        `${borrowerName} (ID: ${schoolId}) requested ${qty}x ${eqName}. Please check the Booking Requests page.`,
        'info'
      );
    });

    return id;
  },

  updateBookingStatus: async (id, status) => {
    await supabase.from('bookings').update({ status }).eq('id', id);
    set((s) => {
      const booking = s.bookings.find((b) => b.id === id);
      if (!booking) return {};

      const newBookings = s.bookings.map((b) => (b.id === id ? { ...b, status } : b));
      const qty = booking.quantity ?? 1;

      let newEquipment = s.equipment;
      if (status === 'approved') {
        // Decrement quantityAvailable only
        newEquipment = s.equipment.map((e) => {
          if (e.id !== booking.equipmentId) return e;
          const newAvailable = Math.max(0, (e.quantityAvailable ?? e.quantity ?? 0) - qty);
          const newStatus: EquipmentStatus = newAvailable === 0 ? 'in-use' : 'available';
          supabase.from('inventory').update({ quantity_available: newAvailable, status: newStatus === 'in-use' ? 'loaned' : 'available' }).eq('id', e.id).then();
          return { ...e, quantityAvailable: newAvailable, status: newStatus };
        });
      } else if (status === 'completed' || status === 'denied') {
        // Return units
        newEquipment = s.equipment.map((e) => {
          if (e.id !== booking.equipmentId) return e;
          const newAvailable = Math.min(e.quantity ?? 0, (e.quantityAvailable ?? 0) + qty);
          supabase.from('inventory').update({ quantity_available: newAvailable, status: 'available' }).eq('id', e.id).then();
          return { ...e, quantityAvailable: newAvailable, status: 'available' as EquipmentStatus };
        });
      }

      return { bookings: newBookings, equipment: newEquipment };
    });

    // ── Post-status notifications ──
    const booking = get().bookings.find((b) => b.id === id);
    if (booking) {
      const eqName = get().equipment.find((e) => e.id === booking.equipmentId)?.name || 'equipment';
      const qty = booking.quantity ?? 1;
      if (status === 'approved') {
        get().createNotification(booking.userId, 'Borrow Request Approved ✅', `${qty}x ${eqName} has been approved. Please collect it from the SA.`, 'success');
      } else if (status === 'denied') {
        get().createNotification(booking.userId, 'Borrow Request Denied ❌', `Your request for ${qty}x ${eqName} was denied by the SA.`, 'warning');
      } else if (status === 'completed') {
        get().createNotification(booking.userId, 'Item Returned 🎉', `${qty}x ${eqName} has been marked as returned. Thank you!`, 'resolved');
      }
    }
  },

  // ── Tickets ──
  createTicket: async (ticket) => {
    const { data, error } = await supabase.from('tickets').insert({
      user_id: ticket.userId,
      type: ticket.type,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      lab: ticket.lab,
      image_url: ticket.imageUrl || null,
    }).select().single();

    const id = data?.id || uid();
    const createdAt = data?.created_at?.split('T')[0] || new Date().toISOString().split('T')[0];
    const updatedAt = new Date().toISOString();
    set((s) => ({
      tickets: [{ ...ticket, id, createdAt, updatedAt }, ...s.tickets],
    }));
    return id;
  },

  updateTicketStatus: async (id, status) => {
    await supabase.from('tickets').update({ status }).eq('id', id);
    set((s) => ({ tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)) }));
  },

  // ── Software Requests ──
  createSoftwareRequest: async (req) => {
    const { data, error } = await supabase.from('software_requests').insert({
      teacher_id: req.teacherId,
      software_name: req.softwareName,
      lab: req.lab,
      status: req.status,
    }).select().single();

    const id = data?.id || uid();
    const createdAt = data?.created_at?.split('T')[0] || new Date().toISOString().split('T')[0];
    set((s) => ({
      softwareRequests: [{ ...req, id, createdAt }, ...s.softwareRequests],
    }));
    return id;
  },

  updateSoftwareRequestStatus: async (id, status) => {
    await supabase.from('software_requests').update({ status }).eq('id', id);
    set((s) => ({
      softwareRequests: s.softwareRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
  },

  // ── Reports ──
  createReport: async (report) => {
    const { data, error } = await supabase.from('lab_reports').insert({
      reported_by: report.teacherId,
      title: report.title,
      details: { description: report.description },
      laboratory_id: 1,
    }).select().single();

    const id = data?.id || uid();
    const createdAt = data?.created_at?.split('T')[0] || new Date().toISOString().split('T')[0];
    set((s) => ({
      reports: [{ ...report, id, createdAt }, ...s.reports],
    }));
    return id;
  },

  // ── Labs ──
  updateLab: async (id, data) => {
    const dbUpdate: any = {};
    if (data.name) dbUpdate.name = data.name;
    if (data.status) dbUpdate.status = data.status;
    if (Object.keys(dbUpdate).length > 0) await supabase.from('laboratories').update(dbUpdate).eq('id', id);
    set((s) => ({ labs: s.labs.map((l) => (l.id === id ? { ...l, ...data } : l)) }));
  },

  // ── Schedules ──
  addSchedule: async (s_) => {
    const { data, error } = await supabase.from('class_schedules').insert({
      teacher_id: s_.teacherId,
      subject: s_.subject,
      time_slot: s_.time,
      lab: s_.lab,
      day: s_.day,
      status: s_.status,
    }).select().single();

    const id = data?.id || uid();
    set((s) => ({ schedules: [...s.schedules, { ...s_, id }] }));
    return id;
  },

  updateSchedule: async (id, data) => {
    const dbUpdate: any = {};
    if (data.subject) dbUpdate.subject = data.subject;
    if (data.time) dbUpdate.time_slot = data.time;
    if (data.lab) dbUpdate.lab = data.lab;
    if (data.day) dbUpdate.day = data.day;
    if (data.status) dbUpdate.status = data.status;
    if (Object.keys(dbUpdate).length > 0) await supabase.from('class_schedules').update(dbUpdate).eq('id', id);
    set((s) => ({ schedules: s.schedules.map((sc) => (sc.id === id ? { ...sc, ...data } : sc)) }));
  },

  deleteSchedule: async (id) => {
    await supabase.from('class_schedules').delete().eq('id', id);
    set((s) => ({ schedules: s.schedules.filter((sc) => sc.id !== id) }));
  },

  // ── Settings ──
  updateSetting: async (id, value) => {
    const setting = get().settings.find((s) => s.id === id);
    if (setting) {
      await supabase.from('system_settings').update({ value }).eq('id', id);
    }
    set((s) => ({
      settings: s.settings.map((st) => (st.id === id ? { ...st, value, updatedAt: new Date().toISOString().split('T')[0] } : st)),
    }));
  },

  // ── Open Lab Slots (Supabase-backed) ──
  addOpenLabSlot: (slot) => {
    const id = uid();
    // Persist to Supabase
    supabase.from('open_lab_slots').insert({
      id, lab_id: slot.labId, day: slot.day, start_time: slot.startTime, end_time: slot.endTime,
    }).then();
    set((s) => ({ openLabSlots: [...s.openLabSlots, { ...slot, id }] }));
    return id;
  },
  updateOpenLabSlot: (id, data) => {
    const dbUpdate: any = {};
    if (data.day) dbUpdate.day = data.day;
    if (data.startTime) dbUpdate.start_time = data.startTime;
    if (data.endTime) dbUpdate.end_time = data.endTime;
    if (data.labId) dbUpdate.lab_id = data.labId;
    supabase.from('open_lab_slots').update(dbUpdate).eq('id', id).then();
    set((s) => ({ openLabSlots: s.openLabSlots.map((sl) => (sl.id === id ? { ...sl, ...data } : sl)) }));
  },
  deleteOpenLabSlot: (id) => {
    supabase.from('open_lab_slots').delete().eq('id', id).then();
    set((s) => ({ openLabSlots: s.openLabSlots.filter((sl) => sl.id !== id) }));
  },

  // ── SA Lab Permissions (Supabase-backed) ──
  updateSALabPermission: (saId, labIds) => {
    // Upsert to Supabase
    supabase.from('sa_lab_permissions').upsert(
      { sa_id: saId, lab_ids: labIds },
      { onConflict: 'sa_id' }
    ).then();
    set((s) => {
      const existing = s.saLabPermissions.find((p) => p.saId === saId);
      if (existing) {
        return { saLabPermissions: s.saLabPermissions.map((p) => (p.saId === saId ? { ...p, labIds } : p)) };
      }
      return { saLabPermissions: [...s.saLabPermissions, { saId, labIds }] };
    });
  },

  // ── Lab Visits (Supabase-backed) ──
  enterLab: (userId, userName, userRole, labId, programCode) => {
    const id = uid();
    const enteredAt = new Date().toISOString();
    const visit: LabVisit = { id, userId, userName, userRole, programCode, labId, enteredAt, leftAt: null, duration: null };
    // Persist to Supabase
    supabase.from('lab_visits').insert({
      id, user_id: userId, user_name: userName, user_role: userRole,
      program_code: programCode, lab_id: labId, entered_at: enteredAt,
    }).then();
    set((s) => ({ labVisits: [visit, ...s.labVisits] }));
    return id;
  },
  leaveLab: (visitId) => {
    const visit = get().labVisits.find((v) => v.id === visitId);
    if (!visit || visit.leftAt) return;
    const leftAt = new Date().toISOString();
    const duration = Math.round((new Date(leftAt).getTime() - new Date(visit.enteredAt).getTime()) / 60000);
    // Persist to Supabase
    supabase.from('lab_visits').update({ left_at: leftAt, duration }).eq('id', visitId).then();
    set((s) => ({
      labVisits: s.labVisits.map((v) =>
        v.id === visitId ? { ...v, leftAt, duration } : v
      ),
    }));
  },
  getActiveVisit: (userId, labId) => {
    return get().labVisits.find((v) => v.userId === userId && v.labId === labId && !v.leftAt);
  },

  // ── SA Assignments (Supabase-backed) ──
  assignSA: async (saId, saName, labIds, adminId) => {
    // Deactivate any existing assignment for this SA
    await supabase.from('sa_assignments').update({ is_active: false }).eq('sa_id', saId);

    // Create new active assignment
    const { data } = await supabase.from('sa_assignments').insert({
      sa_id: saId, sa_name: saName, lab_ids: labIds, assigned_by: adminId, is_active: true,
    }).select().single();

    // Log history
    await supabase.from('sa_assignment_history').insert({
      sa_id: saId, sa_name: saName, lab_ids: labIds, action: 'assigned', changed_by: adminId,
    });

    const newAssignment: SAAssignment = {
      id: data?.id || uid(), saId, saName, labIds, assignedBy: adminId,
      assignedAt: new Date().toISOString(), isActive: true,
    };
    const historyEntry: SAAssignmentHistory = {
      id: uid(), saId, saName, labIds, action: 'assigned', changedBy: adminId,
      changedAt: new Date().toISOString(),
    };

    set((s) => ({
      saAssignments: [...s.saAssignments.filter((a) => a.saId !== saId), newAssignment],
      saAssignmentHistory: [historyEntry, ...s.saAssignmentHistory],
    }));
  },

  removeSAAssignment: async (saId, adminId) => {
    const existing = get().saAssignments.find((a) => a.saId === saId);
    await supabase.from('sa_assignments').update({ is_active: false }).eq('sa_id', saId);
    await supabase.from('sa_assignment_history').insert({
      sa_id: saId, sa_name: existing?.saName || '', lab_ids: existing?.labIds || [],
      action: 'removed', changed_by: adminId,
    });

    const historyEntry: SAAssignmentHistory = {
      id: uid(), saId, saName: existing?.saName || '', labIds: existing?.labIds || [],
      action: 'removed', changedBy: adminId, changedAt: new Date().toISOString(),
    };

    set((s) => ({
      saAssignments: s.saAssignments.filter((a) => a.saId !== saId),
      saAssignmentHistory: [historyEntry, ...s.saAssignmentHistory],
    }));
  },

  getSAForLab: (labId) => {
    return get().saAssignments.find((a) => a.isActive && a.labIds.includes(labId));
  },

  // ── Teacher Lab Reports (Supabase-backed) ──
  submitTeacherLabReport: async (report) => {
    // Auto-detect the SA on duty for this lab
    const saOnDuty = get().saAssignments.find((a) => a.isActive && a.labIds.includes(report.labId));

    const { data } = await supabase.from('teacher_lab_reports').insert({
      teacher_id: report.teacherId, teacher_name: report.teacherName,
      lab_id: report.labId, lab_name: report.labName,
      title: report.title, description: report.description,
      sa_id: saOnDuty?.saId || null, sa_name: saOnDuty?.saName || null,
    }).select().single();

    const id = data?.id || uid();
    const newReport: TeacherLabReport = {
      ...report, id, saId: saOnDuty?.saId || null, saName: saOnDuty?.saName || null,
      submittedAt: new Date().toISOString(),
    };

    set((s) => ({ teacherLabReports: [newReport, ...s.teacherLabReports] }));
    return id;
  },
}));

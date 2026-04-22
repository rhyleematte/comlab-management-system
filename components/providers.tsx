"use client";

import { useEffect } from "react";
import { Toaster } from "sonner";
import { useAppStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { Booking, LabBooking } from "@/lib/types";

// ── Map raw DB row → Booking ──
function mapBookingRow(r: any): Booking {
  return {
    id: r.id,
    userId: r.user_id,
    equipmentId: r.equipment_id,
    status: r.status,
    dueDate: r.due_date,
    createdAt: r.created_at?.split("T")[0] || "",
    borrowerName: r.borrower_name || undefined,
    borrowerSchoolId: r.borrower_school_id || undefined,
    borrowerRole: r.borrower_role || "student",
    labName: r.lab_name || undefined,
    teacherId: r.teacher_id || undefined,
    teacherName: r.teacher_name || undefined,
    timeSlot: r.time_slot || undefined,
    subjectName: r.subject_name || undefined,
    classValidated: r.class_validated ?? false,
    quantity: r.quantity ?? 1,
    section: r.section || undefined,
  };
}

// ── Map raw DB row → LabBooking ──
function mapLabBookingRow(r: any): LabBooking {
  return {
    id: r.id, userId: r.user_id, userName: r.user_name,
    programCode: r.program_code, courseName: r.course_name,
    labId: r.lab_id, labName: r.lab_name, purpose: r.purpose || "",
    bookingDate: r.booking_date, timeStart: r.time_start, timeEnd: r.time_end,
    status: r.status, createdAt: r.created_at,
  };
}

// ── Global Realtime Sync ──
// Runs once at the Providers level so ALL roles (student, teacher, SA, admin)
// get instant live updates without refreshing or logging out.
function useRealtimeSync() {
  useEffect(() => {
    const store = useAppStore.getState;

    // ─ bookings ─
    const bookingCh = supabase
      .channel("rt:bookings")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "bookings" }, (p) => {
        const row = mapBookingRow(p.new);
        useAppStore.setState((s) => ({
          bookings: s.bookings.some((b) => b.id === row.id) ? s.bookings : [row, ...s.bookings],
        }));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings" }, (p) => {
        const row = mapBookingRow(p.new);
        useAppStore.setState((s) => ({
          bookings: s.bookings.map((b) => (b.id === row.id ? row : b)),
        }));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "bookings" }, (p) => {
        useAppStore.setState((s) => ({
          bookings: s.bookings.filter((b) => b.id !== p.old.id),
        }));
      })
      .subscribe();

    // ─ lab_bookings ─
    const labBookingCh = supabase
      .channel("rt:lab_bookings")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "lab_bookings" }, (p) => {
        const row = mapLabBookingRow(p.new);
        useAppStore.setState((s) => ({
          labBookings: s.labBookings.some((b) => b.id === row.id) ? s.labBookings : [row, ...s.labBookings],
        }));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "lab_bookings" }, (p) => {
        const row = mapLabBookingRow(p.new);
        useAppStore.setState((s) => ({
          labBookings: s.labBookings.map((b) => (b.id === row.id ? row : b)),
        }));
      })
      .subscribe();

    // ─ notifications ─
    const notifCh = supabase
      .channel("rt:notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (p) => {
        const r = p.new as any;
        const notif = {
          id: r.id, userId: r.user_id, title: r.title, message: r.message,
          type: r.type as any, isRead: r.is_read, relatedTicketId: r.related_ticket_id,
          createdAt: r.created_at,
        };
        useAppStore.setState((s) => ({
          notifications: s.notifications.some((n) => n.id === notif.id)
            ? s.notifications : [notif, ...s.notifications],
        }));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications" }, (p) => {
        const r = p.new as any;
        useAppStore.setState((s) => ({
          notifications: s.notifications.map((n) => n.id === r.id ? { ...n, isRead: r.is_read } : n),
        }));
      })
      .subscribe();

    // cleanup on unmount
    return () => {
      supabase.removeChannel(bookingCh);
      supabase.removeChannel(labBookingCh);
      supabase.removeChannel(notifCh);
    };
  }, []); // runs once — channels persist for the session
}

export function Providers({ children }: { children: React.ReactNode }) {
  const initializeStore = useAppStore((s) => s.initializeStore);
  const initialized = useAppStore((s) => s.initialized);
  const isLoading = useAppStore((s) => s.isLoading);

  useEffect(() => {
    initializeStore();
  }, [initializeStore]);

  // ── Wire realtime for all roles — no logout needed ──
  useRealtimeSync();

  return (
    <>
      {!initialized && isLoading && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <p className="text-sm font-medium text-gray-500">Loading ComLab Connect...</p>
          </div>
        </div>
      )}
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: "Poppins, sans-serif" } }}
      />
    </>
  );
}

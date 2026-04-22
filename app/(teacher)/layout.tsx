"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import { useAppStore } from '@/lib/store';
import { AuthGuard } from '@/components/auth-guard';
import {
  LayoutDashboard, Users, ClipboardList, Laptop, Bell, Bot,
  LogOut, Shield, X, CheckCheck, Info, CheckCircle2, Package, Building2
} from 'lucide-react';

function TeacherLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const currentUser = useAuthStore((s) => s.currentUser);
  const sessionMinutes = useAuthStore((s) => s.sessionMinutes);
  const logout = useAuthStore((s) => s.logout);

  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);

  const myNotifs = notifications.filter((n) => n.userId === currentUser?.id);
  const unreadCount = myNotifs.filter((n) => !n.isRead).length;

  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = () => { logout(); router.push('/'); };
  const initials = currentUser?.name?.split(' ').map((n) => n[0]).join('') || 'TR';

  const navigation = [
    { name: 'Dashboard', href: '/teacher/dashboard', icon: LayoutDashboard },
    { name: 'Class Schedules', href: '/teacher/schedules', icon: Users },
    { name: 'Lab Reports', href: '/teacher/reports', icon: ClipboardList },
    { name: 'Book Lab Room', href: '/teacher/bookings', icon: Building2 },
    { name: 'Borrow Equipment', href: '/teacher/equipment', icon: Package },
    { name: 'Software Requests', href: '/teacher/software', icon: Laptop },
  ];

  return (
    <div className="min-h-screen bg-gray-50/20 flex font-sans">
      <aside className="w-64 bg-[#f8fafc] border-r border-gray-100 flex flex-col hidden lg:flex">
        <div className="h-16 flex items-center gap-3 px-6 border-b border-gray-100 bg-white">
          <div className="h-8 w-8 bg-amber-500 rounded-lg flex items-center justify-center">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg text-gray-900 tracking-tight">ComLab Connect</span>
        </div>
        <div className="flex-1 py-8 px-4 flex flex-col gap-1">
          <p className="px-4 text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Teacher Menu</p>
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-sm ${isActive ? 'bg-amber-50 text-amber-600 font-semibold' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
              >
                <Icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
        </div>
        <div className="px-4 py-2">
          <div className="flex items-center gap-2 px-4 py-3 bg-red-50/50 rounded-xl mb-4 border border-red-100/50">
            <Shield className="h-4 w-4 text-red-500" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Session</span>
              <span className="text-xs font-medium text-red-500">{sessionMinutes} mins remaining</span>
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-gray-100 mt-auto bg-white">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-sm ring-4 ring-white shadow-sm">
              {initials}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-gray-900">{currentUser?.name || 'Teacher'}</span>
              <span className="text-xs text-gray-500 font-medium capitalize">{currentUser?.role || 'Teacher'}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors">
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header Bar — always visible, contains persistent notification bell */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 lg:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="h-8 w-8 bg-amber-500 rounded-lg flex items-center justify-center">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg text-gray-900">ComLab</span>
          </div>
          <div className="hidden lg:block">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">
              {navigation.find(n => pathname.startsWith(n.href))?.name || 'Teacher Portal'}
            </h2>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {/* Persistent Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative h-10 w-10 rounded-xl bg-gray-50 hover:bg-amber-50 border border-gray-200 flex items-center justify-center transition-colors"
              >
                <Bell className="h-5 w-5 text-gray-500" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {notifOpen && (
                <div className="absolute right-0 top-12 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between p-4 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-amber-500" />
                      <span className="font-bold text-sm text-gray-900">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{unreadCount} new</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          onClick={() => markAllNotificationsRead(currentUser?.id || '')}
                          className="text-[10px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                        >
                          <CheckCheck className="h-3 w-3" /> Mark all read
                        </button>
                      )}
                      <button onClick={() => setNotifOpen(false)} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                    {myNotifs.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell className="h-8 w-8 text-gray-200 mx-auto mb-2" />
                        <p className="text-sm text-gray-400 font-medium">No notifications yet</p>
                      </div>
                    ) : (
                      myNotifs.slice(0, 10).map((notif) => {
                        const Icon = notif.type === 'resolved' || notif.type === 'success' ? CheckCircle2 : Info;
                        return (
                          <div
                            key={notif.id}
                            onClick={() => !notif.isRead && markNotificationRead(notif.id)}
                            className={`flex gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors ${!notif.isRead ? 'bg-blue-50/40' : ''}`}
                          >
                            <div className={`mt-0.5 flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${notif.type === 'resolved' || notif.type === 'success' ? 'bg-emerald-100' : 'bg-blue-100'}`}>
                              <Icon className={`h-4 w-4 ${notif.type === 'resolved' || notif.type === 'success' ? 'text-emerald-600' : 'text-blue-600'}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-bold truncate ${notif.isRead ? 'text-gray-700' : 'text-gray-900'}`}>{notif.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.message}</p>
                              <p className="text-[10px] text-gray-400 mt-1 font-medium">
                                {new Date(notif.createdAt).toLocaleDateString()} · {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            {!notif.isRead && <span className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />}
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="p-3 border-t border-gray-100 bg-gray-50/50">
                    <Link
                      href="/teacher/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block text-center text-xs font-bold text-blue-600 hover:text-blue-700"
                    >
                      View all notifications →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar */}
            <div className="h-9 w-9 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-sm ring-2 ring-amber-200">
              {initials}
            </div>
            <button onClick={handleLogout} className="lg:hidden p-2 text-gray-400 hover:text-gray-900 bg-gray-50 rounded-lg">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-[#fafcff]">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['teacher']}>
      <TeacherLayoutInner>{children}</TeacherLayoutInner>
    </AuthGuard>
  );
}

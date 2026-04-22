"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { sanitizeInput, containsScriptInjection } from '@/lib/security/sanitize';
import { toast } from 'sonner';
import { Laptop, Plus, Send, CheckCircle2, Loader2, Clock, X, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SoftwareRequests() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const softwareRequests = useAppStore((s) => s.softwareRequests);
  const createSoftwareRequest = useAppStore((s) => s.createSoftwareRequest);
  const userId = currentUser?.id || '';
  const myRequests = softwareRequests.filter((r) => r.teacherId === userId);

  const [showForm, setShowForm] = useState(false);
  const [swName, setSwName] = useState('');

  const handleSubmit = () => {
    if (!swName.trim()) { toast.error('Please enter the software name.'); return; }
    if (containsScriptInjection(swName)) { toast.error('Invalid input.'); return; }
    const name = sanitizeInput(swName);
    if (!name || name.length < 2) { toast.error('Software name must be at least 2 characters.'); return; }
    // lab is empty — Admin will assign it
    createSoftwareRequest({ teacherId: userId, softwareName: name, lab: '', status: 'pending' });
    logAudit('SOFTWARE_REQUESTED', userId, currentUser?.name || '', currentUser?.role || '', `Requested: ${name}`);
    toast.success('Software request submitted! Admin will assign the target lab.');
    setSwName(''); setShowForm(false);
  };

  const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
    pending:  { icon: <Loader2 className="h-4 w-4 animate-spin text-amber-500" />,  label: 'Pending Review',  color: 'text-amber-600 bg-amber-50 border-amber-100' },
    approved: { icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,         label: 'Approved',        color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    installed:{ icon: <CheckCircle2 className="h-4 w-4 text-blue-500" />,            label: 'Installed',       color: 'text-blue-600 bg-blue-50 border-blue-100' },
    denied:   { icon: <Clock className="h-4 w-4 text-red-500" />,                    label: 'Denied',          color: 'text-red-600 bg-red-50 border-red-100' },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Software Requests</h1>
          <p className="text-sm text-gray-500 mt-1">Request software installations for lab sessions. Admin will assign the target lab.</p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} className="bg-[#164ac9] hover:bg-blue-800 text-white rounded-xl px-5 font-bold shadow-md">
            <Plus className="h-4 w-4 mr-2" /> New Request
          </Button>
        )}
      </div>

      {showForm && (
        <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-6 space-y-4 animate-in slide-in-from-top duration-300">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900">New Software Request</h2>
              <p className="text-xs text-gray-500 mt-0.5">Enter the name of the software you need. The Admin will assign the lab.</p>
            </div>
            <button onClick={() => setShowForm(false)} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"><X className="h-4 w-4" /></button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Software Name</label>
              <Input
                placeholder="e.g. Microsoft Visual Studio 2022, MATLAB R2024..."
                value={swName}
                onChange={(e) => setSwName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                className="rounded-xl h-11"
              />
            </div>
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-100 rounded-xl">
              <Info className="h-4 w-4 text-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-700 font-medium">The Admin will review your request and assign it to the appropriate lab.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button onClick={handleSubmit} className="bg-[#164ac9] text-white rounded-xl font-bold">
              <Send className="h-4 w-4 mr-2" /> Submit Request
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl">Cancel</Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Requests</p><p className="text-2xl font-bold text-gray-900 mt-1">{myRequests.length}</p></div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending</p><p className="text-2xl font-bold text-amber-600 mt-1">{myRequests.filter((r) => r.status === 'pending').length}</p></div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Approved / Installed</p><p className="text-2xl font-bold text-emerald-600 mt-1">{myRequests.filter((r) => r.status === 'approved' || r.status === 'installed').length}</p></div>
      </div>

      <div className="space-y-3">
        {myRequests.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <Laptop className="h-8 w-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-400">No requests yet</p>
            <p className="text-xs text-gray-400 mt-1">Click "New Request" to submit a software installation request.</p>
          </div>
        ) : (
          myRequests.map((r) => {
            const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
            return (
              <div key={r.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-50 rounded-xl"><Laptop className="h-5 w-5 text-[#164ac9]" /></div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">{r.softwareName}</h3>
                    <p className="text-[10px] text-gray-500 font-semibold mt-0.5">
                      {r.lab ? `Assigned to ${r.lab}` : 'Lab to be assigned by Admin'} · {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {cfg.icon}
                  <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${cfg.color}`}>{cfg.label}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

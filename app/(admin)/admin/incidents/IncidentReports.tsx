"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { hasPermission } from '@/lib/security/rbac';
import { sanitizeInput, containsScriptInjection } from '@/lib/security/sanitize';
import { logAudit } from '@/lib/security/audit-log';
import { toast } from 'sonner';
import { AlertTriangle, Plus, Send, Search, MapPin, Clock, X, FileWarning, CheckCircle2, Loader2, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const LABS = ['Lab 1','Lab 2','Lab 3','Lab 4','Lab 5','Lab 6','Lab 7','Lab 8','Lab 9'];

const STATUS_COLORS: Record<string, string> = {
  open: 'text-amber-600 bg-amber-50 border-amber-100',
  'in-progress': 'text-blue-600 bg-blue-50 border-blue-100',
  resolved: 'text-emerald-600 bg-emerald-50 border-emerald-100',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  open: <AlertTriangle className="h-3.5 w-3.5" />,
  'in-progress': <Loader2 className="h-3.5 w-3.5 animate-spin" />,
  resolved: <CheckCircle2 className="h-3.5 w-3.5" />,
};

export default function IncidentReports() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const tickets = useAppStore((s) => s.tickets);
  const createTicket = useAppStore((s) => s.createTicket);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);
  const users = useAppStore((s) => s.users);

  const role = currentUser?.role;
  const canCreate = hasPermission(role, 'report:create');

  const incidents = tickets.filter((t) => t.type === 'incident');

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [lab, setLab] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'in-progress' | 'resolved'>('all');
  const [filterLab, setFilterLab] = useState('all');

  const filtered = incidents
    .filter((t) => filterStatus === 'all' || t.status === filterStatus)
    .filter((t) => filterLab === 'all' || t.lab.includes(filterLab))
    .filter((t) => t.title.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase()));

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || 'Unknown';

  const handleSubmit = async () => {
    if (!title.trim() || !lab) { toast.error('Title and Lab are required.'); return; }
    if (containsScriptInjection(title) || containsScriptInjection(desc)) { toast.error('Invalid input detected.'); return; }
    const safeTitle = sanitizeInput(title);
    const safeDesc = sanitizeInput(desc);
    await createTicket({
      userId: currentUser?.id || '',
      type: 'incident',
      title: safeTitle,
      description: safeDesc || 'No additional details.',
      status: 'open',
      priority: 'medium',
      lab,
    });
    logAudit('REPORT_SUBMITTED', currentUser?.id || '', currentUser?.name || '', role || '', `Admin incident: ${safeTitle} in ${lab}`);
    toast.success('Incident report created successfully.');
    setTitle(''); setDesc(''); setLab(''); setShowForm(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Incident Reports</h1>
          <p className="text-sm text-gray-500 mt-1">View and manage all lab incident reports from teachers and staff.</p>
        </div>
        {canCreate && !showForm && (
          <Button onClick={() => setShowForm(true)} className="bg-[#164ac9] hover:bg-blue-800 text-white rounded-xl font-bold shadow-md">
            <Plus className="h-4 w-4 mr-2" /> Create Report
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total', value: incidents.length, color: 'text-gray-900' },
          { label: 'Open', value: incidents.filter(t => t.status === 'open').length, color: 'text-amber-600' },
          { label: 'In Progress', value: incidents.filter(t => t.status === 'in-progress').length, color: 'text-blue-600' },
          { label: 'Resolved', value: incidents.filter(t => t.status === 'resolved').length, color: 'text-emerald-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-blue-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-[#164ac9]" />
              </div>
              <h2 className="font-bold text-gray-900">Create Incident Report</h2>
            </div>
            <button onClick={() => setShowForm(false)} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Incident Title *</label>
                <Input placeholder="Brief description of the incident" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl h-11" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Laboratory *</label>
                <select value={lab} onChange={(e) => setLab(e.target.value)} className="h-11 w-full px-4 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">Select laboratory...</option>
                  {LABS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Details</label>
              <textarea
                placeholder="Describe the incident in detail..."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-5 pt-4 border-t border-gray-100">
            <Button onClick={handleSubmit} className="bg-[#164ac9] hover:bg-blue-800 text-white rounded-xl font-bold">
              <Send className="h-4 w-4 mr-2" /> Submit Incident
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl">Cancel</Button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 items-center flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search incidents..." className="pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm w-full focus:outline-none focus:border-blue-300 font-medium" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)} className="h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold bg-white text-gray-700 focus:outline-none">
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
        <select value={filterLab} onChange={(e) => setFilterLab(e.target.value)} className="h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold bg-white text-gray-700 focus:outline-none">
          <option value="all">All Labs</option>
          {LABS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {/* Incidents List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <FileWarning className="h-10 w-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-400">No incidents found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <div key={t.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-bold text-sm text-gray-900">{t.title}</h3>
                    <span className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border ${STATUS_COLORS[t.status]}`}>
                      {STATUS_ICONS[t.status]} {t.status.replace('-', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">{t.description}</p>
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-gray-400"><MapPin className="h-3 w-3" /> {t.lab}</span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-gray-400"><Clock className="h-3 w-3" /> {new Date(t.createdAt).toLocaleDateString()}</span>
                    <span className="text-[10px] font-bold text-gray-400">By: {getUserName(t.userId)}</span>
                  </div>
                </div>
                {t.status !== 'resolved' && (
                  <div className="flex flex-col gap-2">
                    {t.status === 'open' && (
                      <Button size="sm" onClick={() => updateTicketStatus(t.id, 'in-progress')} className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 rounded-xl text-xs font-bold">
                        Acknowledge
                      </Button>
                    )}
                    <Button size="sm" onClick={() => updateTicketStatus(t.id, 'resolved')} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
                      Resolve
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { hasPermission } from '@/lib/security/rbac';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  Search, PackageSearch, Plus, CheckCircle2, Clock, X,
  ShieldCheck, AlertCircle, ImagePlus, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LostFoundManager() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const tickets = useAppStore((s) => s.tickets);
  const users = useAppStore((s) => s.users);
  const createTicket = useAppStore((s) => s.createTicket);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);

  const role = currentUser?.role;
  const canManage = hasPermission(role, 'ticket:update');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [lostTitle, setLostTitle] = useState('');
  const [lostDesc, setLostDesc] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  // Claim verification modal
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [verifySchoolId, setVerifySchoolId] = useState('');
  const [verifyError, setVerifyError] = useState('');

  // Search
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');

  const lostItems = tickets
    .filter((t) => t.type === 'lost-item')
    .filter((t) => filterStatus === 'all' || t.status === filterStatus)
    .filter((t) => t.title.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase()));

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || 'SA';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  };

  const submitItem = async () => {
    if (!canManage) { toast.error('Unauthorized.'); return; }
    if (!lostTitle.trim()) { toast.error('Please enter the item name.'); return; }
    setIsUploading(true);
    let imageUrl = '';
    try {
      if (file) {
        const ext = file.name.split('.').pop();
        const path = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('lost_and_found').upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('lost_and_found').getPublicUrl(path);
        imageUrl = data.publicUrl;
      }
      await createTicket({
        userId: currentUser?.id || '',
        type: 'lost-item',
        title: lostTitle.trim(),
        description: lostDesc.trim() || 'No additional details.',
        imageUrl,
        status: 'open',
        priority: 'medium',
        lab: 'N/A',
      });
      toast.success('Lost & Found item posted successfully!');
      setLostTitle(''); setLostDesc(''); setFile(null); setPreview(null); setShowForm(false);
    } catch (err: any) {
      toast.error(err.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClaimVerify = () => {
    if (!verifySchoolId.trim()) { setVerifyError('Please enter the student\'s School ID.'); return; }
    const student = users.find((u) => u.schoolId === verifySchoolId.trim());
    if (!student) { setVerifyError('No student found with that School ID. Please check and try again.'); return; }
    // Mark as resolved
    if (claimingId) {
      updateTicketStatus(claimingId, 'resolved');
      toast.success(`Item claimed and verified for ${student.name} (${student.schoolId}).`);
    }
    setClaimingId(null); setVerifySchoolId(''); setVerifyError('');
  };

  const unclaimed = lostItems.filter((t) => t.status !== 'resolved').length;
  const claimed = lostItems.filter((t) => t.status === 'resolved').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lost & Found</h1>
          <p className="text-sm text-gray-500 mt-1">Post found items and verify student ownership with School ID.</p>
        </div>
        {canManage && !showForm && (
          <Button onClick={() => setShowForm(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md">
            <Plus className="h-4 w-4 mr-2" /> Post Found Item
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Items</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{lostItems.length + claimed}</p>
        </div>
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
          <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Unclaimed</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{unclaimed}</p>
        </div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
          <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Claimed</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{claimed}</p>
        </div>
      </div>

      {/* Post Form */}
      {showForm && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-gray-900">Post Found Item</h2>
            <button onClick={() => { setShowForm(false); setPreview(null); setFile(null); }} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Item Name *</label>
                <Input placeholder="e.g. Blue USB Flash Drive 32GB" value={lostTitle} onChange={(e) => setLostTitle(e.target.value)} className="rounded-xl h-11" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Details / Where Found</label>
                <Input placeholder="e.g. Found on Lab 3 Desk 4 on Monday morning" value={lostDesc} onChange={(e) => setLostDesc(e.target.value)} className="rounded-xl h-11" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Photo (optional)</label>
                <label className="flex items-center gap-3 p-4 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors">
                  <ImagePlus className="h-5 w-5 text-gray-400" />
                  <span className="text-sm text-gray-500 font-medium">{file ? file.name : 'Click to upload image'}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                </label>
              </div>
            </div>
            <div>
              {preview ? (
                <div className="h-48 relative rounded-xl overflow-hidden border border-gray-200">
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  <button onClick={() => { setFile(null); setPreview(null); }} className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-md">
                    <X className="h-3 w-3 text-gray-600" />
                  </button>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                  <div className="text-center">
                    <ImagePlus className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs text-gray-400 font-medium">Image preview will appear here</p>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
            <Button onClick={submitItem} disabled={isUploading} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold">
              {isUploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading...</> : <><Plus className="h-4 w-4 mr-2" /> Post Item</>}
            </Button>
            <Button variant="outline" onClick={() => { setShowForm(false); setPreview(null); setFile(null); }} className="rounded-xl">Cancel</Button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 items-center flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lost items..."
            className="pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm w-full focus:outline-none focus:border-indigo-300 font-medium"
          />
        </div>
        {(['all', 'open', 'resolved'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${filterStatus === s ? 'bg-indigo-600 text-white' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}
          >
            {s === 'all' ? 'All Items' : s === 'open' ? 'Unclaimed' : 'Claimed'}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      {lostItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <PackageSearch className="h-10 w-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-400">No lost & found items</p>
          <p className="text-xs text-gray-400 mt-1">Post found items using the button above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {lostItems.map((item) => (
            <div key={item.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
              {item.imageUrl && (
                <div className="h-40 w-full bg-gray-100">
                  <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-5 flex flex-col flex-grow">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-sm text-gray-900 pr-2">{item.title}</h3>
                  {item.status === 'resolved' ? (
                    <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold uppercase tracking-wider flex-shrink-0">
                      <CheckCircle2 className="h-3 w-3" /> Claimed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-bold uppercase tracking-wider flex-shrink-0">
                      <Clock className="h-3 w-3" /> Unclaimed
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 flex-grow">{item.description}</p>
                <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-100">
                  <p className="text-[10px] text-gray-400 font-bold uppercase">Posted by: {getUserName(item.userId)}</p>
                  {item.status !== 'resolved' && canManage && (
                    <Button
                      size="sm"
                      onClick={() => { setClaimingId(item.id); setVerifySchoolId(''); setVerifyError(''); }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold"
                    >
                      <ShieldCheck className="h-3 w-3 mr-1" /> Mark Claimed
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Claim Verification Modal */}
      {claimingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-8 shadow-2xl w-full max-w-md border border-gray-100 animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h2 className="font-bold text-gray-900">Student ID Verification</h2>
                <p className="text-xs text-gray-500">Required before returning the item</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-4 mb-5">
              Ask the student to provide their <strong>School ID number</strong>. Enter it below to verify their identity and confirm item ownership.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Student School ID</label>
                <Input
                  placeholder="e.g. 2021-0452"
                  value={verifySchoolId}
                  onChange={(e) => { setVerifySchoolId(e.target.value); setVerifyError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleClaimVerify()}
                  className="rounded-xl h-11 font-mono text-lg tracking-widest"
                  autoFocus
                />
              </div>
              {verifyError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
                  <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                  <p className="text-xs text-red-600 font-medium">{verifyError}</p>
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <Button onClick={handleClaimVerify} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold h-11">
                <ShieldCheck className="h-4 w-4 mr-2" /> Verify & Confirm Claim
              </Button>
              <Button variant="outline" onClick={() => { setClaimingId(null); setVerifySchoolId(''); setVerifyError(''); }} className="rounded-xl">Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

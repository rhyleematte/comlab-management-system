"use client";

import React, { useState, useRef } from 'react';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { logAudit } from '@/lib/security/audit-log';
import { hasPermission } from '@/lib/security/rbac';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  Package, Search, Plus, Wrench, Trash2, Archive,
  TrendingDown, TrendingUp, AlertTriangle, ImagePlus,
  Monitor, Wifi, Box, Cpu, Printer, X, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Monitor: <Monitor className="h-5 w-5" />,
  Laptop: <Monitor className="h-5 w-5" />,
  Networking: <Wifi className="h-5 w-5" />,
  Peripheral: <Box className="h-5 w-5" />,
  Microcontroller: <Cpu className="h-5 w-5" />,
  Printer: <Printer className="h-5 w-5" />,
};

const STATUS_STYLE: Record<string, string> = {
  available: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  'in-use': 'text-blue-600 bg-blue-50 border-blue-200',
  maintenance: 'text-amber-600 bg-amber-50 border-amber-200',
};

function StockBadge({ qty }: { qty: number }) {
  if (qty <= 0) return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 border border-red-100 text-red-600">
      <AlertTriangle className="h-3 w-3" /> OUT
    </span>
  );
  if (qty < 5) return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-100 text-amber-600">
      <TrendingDown className="h-3 w-3" /> LOW
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600">
      <TrendingUp className="h-3 w-3" /> HIGH
    </span>
  );
}

const CATEGORIES = ['Monitor', 'Laptop', 'Networking', 'Peripheral', 'Microcontroller', 'Printer', 'Other'];

export default function InventoryManagement() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const equipment = useAppStore((s) => s.equipment);
  const addEquipment = useAppStore((s) => s.addEquipment);
  const updateEquipment = useAppStore((s) => s.updateEquipment);
  const deleteEquipment = useAppStore((s) => s.deleteEquipment);
  const archiveEquipment = useAppStore((s) => s.archiveEquipment);

  const role = currentUser?.role;
  const canManage = hasPermission(role, 'inventory:create') || hasPermission(role, 'equipment:update');

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Monitor');
  const [status, setStatus] = useState<'available' | 'in-use' | 'maintenance'>('available');
  const [quantity, setQuantity] = useState('1');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const active = equipment.filter((e) => showArchived ? e.archived : !e.archived);
  const filtered = active
    .filter((e) => filterStatus === 'all' || e.status === filterStatus)
    .filter((e) => e.name.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase()));

  const handleFileChange = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0] || null;
    setFile(f); setPreview(f ? URL.createObjectURL(f) : null);
  };

  const resetForm = () => {
    setName(''); setCategory('Monitor'); setStatus('available');
    setQuantity('1'); setFile(null); setPreview(null); setShowForm(false);
  };

  const handleAdd = async () => {
    if (!name.trim()) { toast.error('Item name is required.'); return; }
    const qty = parseInt(quantity) || 1;
    setIsUploading(true);
    let imageUrl = '';
    try {
      if (file) {
        const ext = file.name.split('.').pop();
        const path = `${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('inventory-images').upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('inventory-images').getPublicUrl(path);
        imageUrl = data.publicUrl;
      }
      await addEquipment({
        name: name.trim(), category, status, assignedTo: null, lab: '',
        quantity: qty, quantityAvailable: qty, imageUrl: imageUrl || undefined, archived: false,
      });
      logAudit('EQUIPMENT_ADDED', currentUser?.id || '', currentUser?.name || '', role || '', `Added: ${name.trim()}`);
      toast.success(`${name.trim()} added to inventory!`);
      resetForm();
    } catch (err: any) {
      toast.error(err.message || 'Failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleToggleMaintenance = (id: string, name: string, current: string) => {
    if (!canManage) { toast.error('Unauthorized.'); return; }
    const next = current === 'maintenance' ? 'available' : 'maintenance';
    updateEquipment(id, { status: next as any });
    logAudit('EQUIPMENT_UPDATED', currentUser?.id || '', currentUser?.name || '', role || '', `${name} → ${next}`);
    toast.success(`${name} marked as ${next}`);
  };

  const handleQtyChange = (id: string, qty: number) => {
    if (qty < 0) return;
    updateEquipment(id, { quantity: qty, quantityAvailable: qty });
    toast.success('Quantity updated.');
  };

  const handleArchive = (item: typeof equipment[0]) => {
    if (!confirm(`Archive "${item.name}"?`)) return;
    archiveEquipment(item.id);
    toast.success(`${item.name} archived.`);
  };

  const handleDelete = (item: typeof equipment[0]) => {
    if (!confirm(`Permanently delete "${item.name}"?`)) return;
    deleteEquipment(item.id);
    toast.success(`${item.name} deleted.`);
  };

  const totalActive = equipment.filter((e) => !e.archived).length;
  const lowStock = equipment.filter((e) => !e.archived && (e.quantityAvailable ?? e.quantity) < 5 && (e.quantityAvailable ?? e.quantity) > 0).length;
  const outOfStock = equipment.filter((e) => !e.archived && (e.quantityAvailable ?? e.quantity) <= 0).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage and monitor all lab equipment, quantities, and item status.</p>
        </div>
        {canManage && !showForm && (
          <Button onClick={() => setShowForm(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md">
            <Plus className="h-4 w-4 mr-2" /> Add Equipment
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm"><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Items</p><p className="text-2xl font-bold text-gray-900 mt-1">{totalActive}</p></div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100"><p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Available</p><p className="text-2xl font-bold text-emerald-600 mt-1">{equipment.filter(e => !e.archived && e.status === 'available').length}</p></div>
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100"><p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Low Stock</p><p className="text-2xl font-bold text-amber-600 mt-1">{lowStock}</p></div>
        <div className="bg-red-50 p-4 rounded-xl border border-red-100"><p className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Out of Stock</p><p className="text-2xl font-bold text-red-600 mt-1">{outOfStock}</p></div>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-gray-900 flex items-center gap-2"><Package className="h-5 w-5 text-emerald-600" /> Add New Equipment</h2>
            <button onClick={resetForm} className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Item Name *</label>
                <Input placeholder="e.g. Dell 27&quot; Monitor, Arduino Kit..." value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl h-11" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-11 w-full px-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-emerald-500 outline-none">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Quantity</label>
                  <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="rounded-xl h-11" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Initial Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="h-11 w-full px-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:ring-2 focus:ring-emerald-500 outline-none">
                  <option value="available">Available</option>
                  <option value="in-use">In Use</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-1.5 block">Item Photo</label>
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors">
                {preview ? <img src={preview} alt="Preview" className="h-full w-full object-contain p-2" /> : (
                  <><ImagePlus className="h-8 w-8 text-gray-300 mb-2" /><span className="text-xs text-gray-400 font-medium">Click to upload photo</span></>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
              {preview && <button onClick={() => { setFile(null); setPreview(null); if (fileRef.current) fileRef.current.value = ''; }} className="text-xs text-red-500 font-bold mt-2 flex items-center gap-1"><X className="h-3 w-3" /> Remove</button>}
            </div>
          </div>
          <div className="flex gap-3 mt-5 pt-4 border-t border-gray-100">
            <Button onClick={handleAdd} disabled={isUploading} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold">
              {isUploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading...</> : <><Plus className="h-4 w-4 mr-2" /> Add to Inventory</>}
            </Button>
            <Button variant="outline" onClick={resetForm} className="rounded-xl">Cancel</Button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 items-center flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search inventory..." className="pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm w-full focus:outline-none focus:border-emerald-300 font-medium" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold bg-white text-gray-700 focus:outline-none">
          <option value="all">All Status</option>
          <option value="available">Available</option>
          <option value="in-use">In Use</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <button onClick={() => setShowArchived(!showArchived)} className={`h-10 px-4 rounded-xl border text-xs font-bold transition-colors ${showArchived ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}>
          <Archive className="h-3.5 w-3.5 inline mr-1.5" />{showArchived ? 'Viewing Archived' : 'Show Archived'}
        </button>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <Package className="h-10 w-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-400">{showArchived ? 'No archived items' : 'No equipment found'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const qty = item.quantityAvailable ?? item.quantity ?? 0;
            return (
              <div key={item.id} className={`bg-white border rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-shadow ${item.archived ? 'opacity-60 border-gray-200' : 'border-gray-100'}`}>
                <div className="h-32 bg-gray-50 relative">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      {CATEGORY_ICONS[item.category] || <Package className="h-10 w-10" />}
                    </div>
                  )}
                  <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border ${STATUS_STYLE[item.status]}`}>
                    {item.status}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-bold text-sm text-gray-900">{item.name}</h3>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">{item.category}</p>
                    </div>
                    <StockBadge qty={qty} />
                  </div>
                  {canManage && !item.archived && (
                    <div className="flex items-center gap-2 mt-3 mb-2">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Qty:</span>
                      <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                        <button onClick={() => handleQtyChange(item.id, qty - 1)} className="px-2.5 py-1 text-sm font-bold text-gray-600 hover:bg-gray-100 border-r border-gray-200">−</button>
                        <span className="px-3 py-1 text-sm font-bold text-gray-900 min-w-[2.5rem] text-center">{qty}</span>
                        <button onClick={() => handleQtyChange(item.id, qty + 1)} className="px-2.5 py-1 text-sm font-bold text-gray-600 hover:bg-gray-100 border-l border-gray-200">+</button>
                      </div>
                    </div>
                  )}
                  {canManage && !item.archived && (
                    <div className="flex gap-1.5 mt-3 pt-3 border-t border-gray-100">
                      <button onClick={() => handleToggleMaintenance(item.id, item.name, item.status)} className="flex-1 flex items-center justify-center gap-1 py-2 text-[11px] font-bold text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg border border-gray-200 hover:border-amber-200 transition-colors" title="Toggle maintenance">
                        <Wrench className="h-3.5 w-3.5" /> Maintenance
                      </button>
                      <button onClick={() => handleArchive(item)} className="flex items-center justify-center gap-1 px-3 py-2 text-[11px] font-bold text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg border border-gray-200 hover:border-amber-200 transition-colors" title="Archive">
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleDelete(item)} className="flex items-center justify-center gap-1 px-3 py-2 text-[11px] font-bold text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg border border-gray-200 hover:border-red-200 transition-colors" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

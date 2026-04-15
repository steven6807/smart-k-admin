'use client';

import { useState } from 'react';
import { Car, Plus, LogIn, LogOut, Clock } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { useAuthStore } from '@/stores/auth-store';
import { formatDate, cn, getStatusBadgeClass } from '@/lib/utils';
import { ParkingRecord } from '@/lib/types';
import Dialog from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast';

const statusLabels: Record<string, string> = { registered: '등록', entered: '입차', exited: '출차', expired: '만료' };
const statusColors: Record<string, string> = { registered: 'bg-blue-100 text-blue-700', entered: 'bg-green-100 text-green-700', exited: 'bg-gray-100 text-gray-700', expired: 'bg-red-100 text-red-700' };

export default function ParkingPage() {
  const parkingRecords = useAppStore(s => s.parkingRecords);
  const units = useAppStore(s => s.units);
  const addParkingRecord = useAppStore(s => s.addParkingRecord);
  const updateParkingStatus = useAppStore(s => s.updateParkingStatus);
  const addAuditLog = useAppStore(s => s.addAuditLog);
  const user = useAuthStore(s => s.user);

  const [showNew, setShowNew] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState({ unit_id: '', visitor_name: '', vehicle_number: '', vehicle_type: 'car' as ParkingRecord['vehicle_type'], purpose: '' });

  const filtered = parkingRecords.filter(r => statusFilter === 'all' || r.status === statusFilter);
  const activeCount = parkingRecords.filter(r => r.status === 'entered').length;

  function handleCreate() {
    if (!form.unit_id || !form.visitor_name || !form.vehicle_number) return;
    const record: ParkingRecord = {
      id: `pk_${Date.now()}`, ...form,
      registered_by: user?.name || 'Admin', status: 'registered',
      created_at: new Date().toISOString().split('T')[0],
    };
    addParkingRecord(record);
    addAuditLog({ action: 'create', entity_type: 'parking', entity_id: record.id, description: `방문차량 ${form.vehicle_number} 등록 (Unit ${units.find(u => u.id === form.unit_id)?.unit_number})`, user_name: user?.name || '', user_role: user?.role || '' });
    toast('success', '방문 차량이 등록되었습니다.');
    setShowNew(false);
    setForm({ unit_id: '', visitor_name: '', vehicle_number: '', vehicle_type: 'car', purpose: '' });
  }

  function handleStatusChange(id: string, status: ParkingRecord['status']) {
    updateParkingStatus(id, status);
    toast('success', `차량 상태가 "${statusLabels[status]}"(으)로 변경되었습니다.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">주차 관리</h1>
          <p className="text-sm text-muted-foreground mt-1">방문 차량 등록 및 현황 · 현재 입차: <span className="font-semibold text-green-600">{activeCount}대</span></p>
        </div>
        <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
          <Plus className="w-4 h-4" />차량 등록
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'registered', 'entered', 'exited'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={cn('px-3 py-1.5 text-xs rounded-lg transition-colors',
              statusFilter === s ? 'bg-primary text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80')}>
            {s === 'all' ? '전체' : statusLabels[s]} ({s === 'all' ? parkingRecords.length : parkingRecords.filter(r => r.status === s).length})
          </button>
        ))}
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">호실</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">방문자</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">차량번호</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">목적</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">입차</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">출차</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">상태</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">관리</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">등록된 차량이 없습니다.</td></tr>
              )}
              {filtered.map(r => {
                const unit = units.find(u => u.id === r.unit_id);
                return (
                  <tr key={r.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{unit?.unit_number || '-'}</td>
                    <td className="px-4 py-3">{r.visitor_name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.vehicle_number}</td>
                    <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{r.purpose || '-'}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-xs">{r.entry_time?.replace('T', ' ') || '-'}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-xs">{r.exit_time?.replace('T', ' ') || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', statusColors[r.status])}>{statusLabels[r.status]}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {r.status === 'registered' && (
                          <button onClick={() => handleStatusChange(r.id, 'entered')} className="p-1.5 hover:bg-green-50 rounded text-green-600" title="입차">
                            <LogIn className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {r.status === 'entered' && (
                          <button onClick={() => handleStatusChange(r.id, 'exited')} className="p-1.5 hover:bg-gray-100 rounded text-gray-600" title="출차">
                            <LogOut className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Record Dialog */}
      <Dialog open={showNew} onClose={() => setShowNew(false)} title="방문 차량 등록" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">호실 *</label>
            <select value={form.unit_id} onChange={e => setForm(p => ({ ...p, unit_id: e.target.value }))}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
              <option value="">선택</option>
              {units.filter(u => u.status === 'occupied').map(u => <option key={u.id} value={u.id}>{u.unit_number}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">방문자명 *</label>
              <input type="text" value={form.visitor_name} onChange={e => setForm(p => ({ ...p, visitor_name: e.target.value }))}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">차량번호 *</label>
              <input type="text" value={form.vehicle_number} onChange={e => setForm(p => ({ ...p, vehicle_number: e.target.value }))}
                placeholder="12가 3456" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">차량 유형</label>
              <select value={form.vehicle_type} onChange={e => setForm(p => ({ ...p, vehicle_type: e.target.value as ParkingRecord['vehicle_type'] }))}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
                <option value="car">승용차</option><option value="motorcycle">오토바이</option><option value="van">승합차</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">방문 목적</label>
              <input type="text" value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))}
                placeholder="예: 가족 방문" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowNew(false)} className="px-4 py-2 text-sm text-muted-foreground">취소</button>
            <button onClick={handleCreate} disabled={!form.unit_id || !form.visitor_name || !form.vehicle_number}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">등록</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

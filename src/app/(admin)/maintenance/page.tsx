'use client';

import { useState } from 'react';
import { Wrench, Plus, AlertTriangle, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { formatPHP, formatDate, cn, getStatusBadgeClass } from '@/lib/utils';
import { MaintenanceRequest } from '@/lib/types';
import Dialog from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast';

const statusLabels: Record<string, string> = { open: '접수', in_progress: '진행중', done: '완료', closed: '종결' };
const priorityLabels: Record<string, string> = { low: '낮음', normal: '보통', high: '높음', urgent: '긴급' };
const priorityColors: Record<string, string> = { low: 'text-gray-500', normal: 'text-blue-500', high: 'text-orange-500', urgent: 'text-red-600' };
const categoryLabels: Record<string, string> = { plumbing: '배관', electrical: '전기', ac: '에어컨', etc: '기타' };
const channelLabels: Record<string, string> = { app: '앱', kakao: '카카오톡', phone: '전화', visit: '방문' };

export default function MaintenancePage() {
  const maintenanceRequests = useAppStore(s => s.maintenanceRequests);
  const units = useAppStore(s => s.units);
  const addMaintenanceRequest = useAppStore(s => s.addMaintenanceRequest);
  const updateMaintenanceRequest = useAppStore(s => s.updateMaintenanceRequest);

  const [showNew, setShowNew] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [newReq, setNewReq] = useState({
    unit_id: '', category: 'plumbing' as MaintenanceRequest['category'],
    title: '', description: '', priority: 'normal' as MaintenanceRequest['priority'],
    request_channel: 'app' as MaintenanceRequest['request_channel'],
  });

  const filtered = maintenanceRequests.filter(r => statusFilter === 'all' || r.status === statusFilter);

  function handleCreate() {
    if (!newReq.unit_id || !newReq.title) return;
    const today = new Date().toISOString().split('T')[0];
    addMaintenanceRequest({
      id: `m_${Date.now()}`,
      unit_id: newReq.unit_id,
      requested_by: 'manager',
      request_channel: newReq.request_channel,
      category: newReq.category,
      title: newReq.title,
      description: newReq.description,
      priority: newReq.priority,
      status: 'open',
      created_at: today,
      updated_at: today,
    });
    toast('success', '유지보수 요청이 등록되었습니다.');
    setShowNew(false);
    setNewReq({ unit_id: '', category: 'plumbing', title: '', description: '', priority: 'normal', request_channel: 'app' });
  }

  function handleStatusChange(id: string, newStatus: MaintenanceRequest['status']) {
    const data: Partial<MaintenanceRequest> = { status: newStatus };
    if (newStatus === 'done') data.completed_date = new Date().toISOString().split('T')[0];
    updateMaintenanceRequest(id, data);
    toast('success', `상태가 "${statusLabels[newStatus]}"(으)로 변경되었습니다.`);
  }

  const nextStatus: Record<string, MaintenanceRequest['status']> = {
    open: 'in_progress', in_progress: 'done', done: 'closed',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">유지보수 관리</h1>
          <p className="text-sm text-muted-foreground mt-1">수리 요청 {maintenanceRequests.length}건 ({filtered.filter(r => r.status === 'open').length}건 접수 대기)</p>
        </div>
        <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
          <Plus className="w-4 h-4" />요청 등록
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'open', 'in_progress', 'done', 'closed'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={cn('px-3 py-1.5 text-xs rounded-lg transition-colors',
              statusFilter === s ? 'bg-primary text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80')}>
            {s === 'all' ? '전체' : statusLabels[s]}
            {s !== 'all' && ` (${maintenanceRequests.filter(r => r.status === s).length})`}
          </button>
        ))}
      </div>

      {/* Request Cards */}
      <div className="space-y-4">
        {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">요청이 없습니다.</p>}
        {filtered.map(req => {
          const unit = units.find(u => u.id === req.unit_id);
          const next = nextStatus[req.status];
          return (
            <div key={req.id} className="bg-white rounded-xl border border-border p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                    req.priority === 'urgent' || req.priority === 'high' ? 'bg-red-100' : 'bg-muted')}>
                    {req.priority === 'urgent' || req.priority === 'high'
                      ? <AlertTriangle className="w-5 h-5 text-red-600" />
                      : <Wrench className="w-5 h-5 text-muted-foreground" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{req.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Unit {unit?.unit_number} · {categoryLabels[req.category]} · {channelLabels[req.request_channel]} · {formatDate(req.created_at)}
                    </p>
                    {req.description && <p className="text-sm text-muted-foreground mt-2">{req.description}</p>}
                    {req.assigned_to && <p className="text-xs text-muted-foreground mt-2">담당: {req.assigned_to}</p>}
                    {req.cost !== undefined && req.cost > 0 && (
                      <p className="text-xs mt-1">비용: <span className="font-medium">{formatPHP(req.cost)}</span> ({req.cost_charged_to === 'owner' ? '건물주' : '임차인'} 부담)</p>
                    )}
                    {req.completed_date && <p className="text-xs text-green-600 mt-1">완료일: {formatDate(req.completed_date)}</p>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getStatusBadgeClass(req.status))}>
                    {statusLabels[req.status]}
                  </span>
                  <span className={cn('text-xs font-medium', priorityColors[req.priority])}>
                    {priorityLabels[req.priority]}
                  </span>
                  {next && (
                    <button onClick={() => handleStatusChange(req.id, next)}
                      className="flex items-center gap-1 mt-1 px-2 py-1 text-xs bg-muted hover:bg-muted/80 rounded text-foreground transition-colors">
                      <ArrowRight className="w-3 h-3" />{statusLabels[next]}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* New Request Dialog */}
      <Dialog open={showNew} onClose={() => setShowNew(false)} title="유지보수 요청 등록" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">호실 *</label>
            <select value={newReq.unit_id} onChange={e => setNewReq(p => ({ ...p, unit_id: e.target.value }))}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
              <option value="">선택</option>
              {units.map(u => <option key={u.id} value={u.id}>{u.unit_number} ({u.floor}F)</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">분류</label>
              <select value={newReq.category} onChange={e => setNewReq(p => ({ ...p, category: e.target.value as MaintenanceRequest['category'] }))}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
                <option value="plumbing">배관</option><option value="electrical">전기</option><option value="ac">에어컨</option><option value="etc">기타</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">우선순위</label>
              <select value={newReq.priority} onChange={e => setNewReq(p => ({ ...p, priority: e.target.value as MaintenanceRequest['priority'] }))}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
                <option value="low">낮음</option><option value="normal">보통</option><option value="high">높음</option><option value="urgent">긴급</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">접수 채널</label>
            <select value={newReq.request_channel} onChange={e => setNewReq(p => ({ ...p, request_channel: e.target.value as MaintenanceRequest['request_channel'] }))}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
              <option value="app">앱</option><option value="kakao">카카오톡</option><option value="phone">전화</option><option value="visit">방문</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">제목 *</label>
            <input type="text" value={newReq.title} onChange={e => setNewReq(p => ({ ...p, title: e.target.value }))}
              placeholder="수리 요청 제목" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">설명</label>
            <textarea value={newReq.description} onChange={e => setNewReq(p => ({ ...p, description: e.target.value }))}
              rows={3} placeholder="상세 내용..." className="w-full px-3 py-2 border border-border rounded-lg text-sm resize-none" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowNew(false)} className="px-4 py-2 text-sm text-muted-foreground">취소</button>
            <button onClick={handleCreate} disabled={!newReq.unit_id || !newReq.title}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">등록</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

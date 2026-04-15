'use client';

import { useState } from 'react';
import { Plus, Search, RefreshCw, XCircle } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { useAuthStore } from '@/stores/auth-store';
import { formatPHP, formatKRW, formatDate, getDDay, cn, getStatusBadgeClass } from '@/lib/utils';
import Link from 'next/link';
import { toast } from '@/components/ui/toast';
import Dialog, { ConfirmDialog } from '@/components/ui/dialog';

export default function LeasesPage() {
  const leases = useAppStore(s => s.leases);
  const units = useAppStore(s => s.units);
  const tenants = useAppStore(s => s.tenants);
  const renewLease = useAppStore(s => s.renewLease);
  const terminateLease = useAppStore(s => s.terminateLease);
  const addAuditLog = useAppStore(s => s.addAuditLog);
  const user = useAuthStore(s => s.user);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Renew dialog
  const [renewId, setRenewId] = useState<string | null>(null);
  const [renewDate, setRenewDate] = useState('');

  // Terminate dialog
  const [terminateId, setTerminateId] = useState<string | null>(null);
  const [terminateReason, setTerminateReason] = useState('');

  const filteredLeases = leases.filter(l => {
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    if (search) {
      const tenant = tenants.find(t => t.id === l.tenant_id);
      const unit = units.find(u => u.id === l.unit_id);
      const s = search.toLowerCase();
      return tenant?.first_name.toLowerCase().includes(s) || tenant?.last_name.toLowerCase().includes(s) || unit?.unit_number.includes(search);
    }
    return true;
  });

  const statusLabels: Record<string, string> = { active: '계약중', expired: '만료', terminated: '해지' };
  const leaseTypeLabels: Record<string, string> = { monthly: '월세', long_term: '장기', short_term: '단기' };

  function handleRenew() {
    if (renewId && renewDate) {
      renewLease(renewId, renewDate);
      addAuditLog({ action: 'renew', entity_type: 'lease', entity_id: renewId, description: `계약 갱신 (종료일: ${renewDate})`, user_name: user?.name || '', user_role: user?.role || '' });
      toast('success', '계약이 갱신되었습니다.');
      setRenewId(null);
      setRenewDate('');
    }
  }

  function handleTerminate() {
    if (terminateId) {
      terminateLease(terminateId, terminateReason || '계약 해지');
      addAuditLog({ action: 'terminate', entity_type: 'lease', entity_id: terminateId, description: `계약 해지 (사유: ${terminateReason || '계약 해지'})`, user_name: user?.name || '', user_role: user?.role || '' });
      toast('info', '계약이 해지되었습니다.');
      setTerminateId(null);
      setTerminateReason('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">임대차 관리</h1>
          <p className="text-sm text-muted-foreground mt-1">계약 목록 및 관리</p>
        </div>
        <Link href="/leases/new" className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />신규 계약
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" placeholder="임차인 또는 호실 검색..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-lg bg-white cursor-pointer">
          <option value="all">전체 상태</option><option value="active">계약중</option><option value="expired">만료</option><option value="terminated">해지</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">호실</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">임차인</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">유형</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">기간</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">월세 (PHP)</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">월세 (KRW)</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">상태</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">D-Day</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">관리</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeases.map(lease => {
                const unit = units.find(u => u.id === lease.unit_id);
                const tenant = tenants.find(t => t.id === lease.tenant_id);
                const dday = getDDay(lease.end_date);
                return (
                  <tr key={lease.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{unit?.unit_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{tenant?.last_name} {tenant?.first_name}</p>
                      <p className="text-xs text-muted-foreground">{tenant?.nationality}</p>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell"><span className="px-2 py-0.5 bg-muted rounded text-xs">{leaseTypeLabels[lease.lease_type]}</span></td>
                    <td className="px-4 py-3">
                      <p className="text-xs">{formatDate(lease.start_date)}</p>
                      <p className="text-xs text-muted-foreground">~ {formatDate(lease.end_date)}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatPHP(lease.monthly_rent)}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell">{formatKRW(lease.monthly_rent)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getStatusBadgeClass(lease.status))}>{statusLabels[lease.status]}</span>
                    </td>
                    <td className="px-4 py-3 text-center hidden lg:table-cell">
                      {lease.status === 'active' && (
                        <span className={cn('text-xs font-bold', dday <= 7 ? 'text-red-600' : dday <= 30 ? 'text-yellow-600' : 'text-muted-foreground')}>
                          {dday > 0 ? `D-${dday}` : dday === 0 ? 'D-Day' : `D+${Math.abs(dday)}`}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {lease.status === 'active' && (
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => { setRenewId(lease.id); setRenewDate(''); }} className="p-1.5 hover:bg-blue-50 rounded text-blue-600" title="갱신">
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => { setTerminateId(lease.id); setTerminateReason(''); }} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="해지">
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">총 {filteredLeases.length}건의 계약</p>

      {/* Renew Dialog */}
      <Dialog open={!!renewId} onClose={() => setRenewId(null)} title="계약 갱신" description="새로운 종료일을 설정합니다" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">새 종료일</label>
            <input type="date" value={renewDate} onChange={e => setRenewDate(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setRenewId(null)} className="px-4 py-2 text-sm text-muted-foreground">취소</button>
            <button onClick={handleRenew} disabled={!renewDate} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">갱신 확인</button>
          </div>
        </div>
      </Dialog>

      {/* Terminate Dialog */}
      <Dialog open={!!terminateId} onClose={() => setTerminateId(null)} title="계약 해지" description="해지 사유를 입력하세요" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">해지 사유</label>
            <textarea value={terminateReason} onChange={e => setTerminateReason(e.target.value)} rows={3} placeholder="해지 사유를 입력하세요..."
              className="w-full px-3 py-2 border border-border rounded-lg text-sm resize-none" />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setTerminateId(null)} className="px-4 py-2 text-sm text-muted-foreground">취소</button>
            <button onClick={handleTerminate} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700">해지 확인</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

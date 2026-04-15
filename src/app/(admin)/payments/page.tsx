'use client';

import { useState } from 'react';
import { CreditCard, Check, AlertTriangle, Search } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { useAuthStore } from '@/stores/auth-store';
import { formatPHP, formatKRW, formatDate, cn, getStatusBadgeClass } from '@/lib/utils';
import { toast } from '@/components/ui/toast';

export default function PaymentsPage() {
  const payments = useAppStore(s => s.payments);
  const leases = useAppStore(s => s.leases);
  const addAuditLog = useAppStore(s => s.addAuditLog);
  const user = useAuthStore(s => s.user);
  const units = useAppStore(s => s.units);
  const tenants = useAppStore(s => s.tenants);
  const confirmPayment = useAppStore(s => s.confirmPayment);
  const [monthFilter, setMonthFilter] = useState('2026-04');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredPayments = payments.filter(p => {
    if (monthFilter && !p.due_date.startsWith(monthFilter)) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    return true;
  });

  const totalDue = filteredPayments.reduce((s, p) => s + p.amount_due, 0);
  const totalPaid = filteredPayments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount_paid || 0), 0);
  const overdueCount = filteredPayments.filter(p => p.status === 'overdue').length;
  const pendingCount = filteredPayments.filter(p => p.status === 'pending').length;

  const statusLabels: Record<string, string> = {
    pending: '대기', paid: '완료', overdue: '연체', partial: '부분납부',
  };
  const methodLabels: Record<string, string> = {
    cash: '현금', gcash: 'GCash', bank_transfer: '계좌이체',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">납부 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">월별 임대료 납부 현황</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted-foreground">청구 총액</p>
          <p className="text-xl font-bold mt-1">{formatPHP(totalDue)}</p>
          <p className="text-xs text-muted-foreground">{formatKRW(totalDue)}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted-foreground">수납 완료</p>
          <p className="text-xl font-bold text-green-600 mt-1">{formatPHP(totalPaid)}</p>
          <p className="text-xs text-muted-foreground">{formatKRW(totalPaid)}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted-foreground">납부 대기</p>
          <p className="text-xl font-bold text-yellow-600 mt-1">{pendingCount}건</p>
          <p className="text-xs text-muted-foreground">{formatPHP(totalDue - totalPaid)}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <p className="text-xs text-muted-foreground">연체</p>
          <p className="text-xl font-bold text-red-600 mt-1">{overdueCount}건</p>
          <p className="text-xs text-muted-foreground">즉시 확인 필요</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="month"
          value={monthFilter}
          onChange={e => setMonthFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-lg bg-white"
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-lg bg-white cursor-pointer"
        >
          <option value="all">전체 상태</option>
          <option value="pending">대기</option>
          <option value="paid">완료</option>
          <option value="overdue">연체</option>
        </select>
      </div>

      {/* Payment Table */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">호실</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">임차인</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">납부일</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">청구액 (PHP)</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">청구액 (KRW)</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">방법</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">상태</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">확인</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map(p => {
                const lease = leases.find(l => l.id === p.lease_id);
                const unit = units.find(u => u.id === lease?.unit_id);
                const tenant = tenants.find(t => t.id === lease?.tenant_id);

                return (
                  <tr
                    key={p.id}
                    className={cn(
                      'border-t border-border transition-colors',
                      p.status === 'overdue' ? 'bg-red-50/50' : 'hover:bg-muted/30'
                    )}
                  >
                    <td className="px-4 py-3 font-medium">{unit?.unit_number || '-'}</td>
                    <td className="px-4 py-3">{tenant ? `${tenant.last_name} ${tenant.first_name}` : '-'}</td>
                    <td className="px-4 py-3">{formatDate(p.due_date)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatPHP(p.amount_due)}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell">{formatKRW(p.amount_due)}</td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      {p.payment_method ? methodLabels[p.payment_method] || p.payment_method : '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getStatusBadgeClass(p.status))}>
                        {statusLabels[p.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {p.status === 'pending' || p.status === 'overdue' ? (
                        <button onClick={() => { confirmPayment(p.id, lease?.payment_method || 'cash'); addAuditLog({ action: 'confirm', entity_type: 'payment', entity_id: p.id, description: `납부 확인 (${unit?.unit_number} / ${formatPHP(p.amount_due)})`, user_name: user?.name || '', user_role: user?.role || '' }); toast('success', '납부가 확인되었습니다.'); }} className="p-1.5 hover:bg-green-50 rounded text-green-600" title="납부 확인">
                          <Check className="w-4 h-4" />
                        </button>
                      ) : p.status === 'paid' ? (
                        <Check className="w-4 h-4 text-green-500 mx-auto" />
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">총 {filteredPayments.length}건</p>
    </div>
  );
}

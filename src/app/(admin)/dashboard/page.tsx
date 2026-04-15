'use client';

import { Building2, Users, TrendingUp, AlertTriangle, DoorOpen, Shield, Zap } from 'lucide-react';
import { useAppStore, getDashboardKPI as calcKPI, getExpiringLeases as calcExpiring } from '@/lib/api/store';
import { TOTAL_FLOORS } from '@/lib/mock-data';
import { formatPHP, formatKRW, getDDay, formatDate, getStatusBadgeClass, cn } from '@/lib/utils';
import { useT } from '@/stores/lang-store';
import Link from 'next/link';

export default function DashboardPage() {
  const t = useT();
  const units = useAppStore(s => s.units);
  const leases = useAppStore(s => s.leases);
  const tenants = useAppStore(s => s.tenants);
  const payments = useAppStore(s => s.payments);
  const utilityChecks = useAppStore(s => s.utilityChecks);
  const monthlyVisits = useAppStore(s => s.monthlyVisits);

  const kpi = calcKPI({ units, leases, utilityChecks, monthlyVisits });
  const expiring = calcExpiring(leases, 30);

  // 최근 납부 (최근 5건)
  const recentPayments = payments
    .filter(p => p.status === 'paid')
    .sort((a, b) => b.paid_date!.localeCompare(a.paid_date!))
    .slice(0, 5);

  // 층별 입주 현황 (25층, 2층 제외)
  const floors = Array.from({ length: TOTAL_FLOORS }, (_, i) => i + 1).filter(f => f !== 2);
  const floorData = floors.map(floor => {
    const floorUnits = units.filter(u => u.floor === floor);
    const occupied = floorUnits.filter(u => u.status === 'occupied').length;
    const total = floorUnits.length;
    return { floor, occupied, total, rate: total > 0 ? Math.round((occupied / total) * 100) : 0 };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('dash.title')}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t('dash.subtitle')}</p>
      </div>

      {/* Emergency Alert */}
      {kpi.emergencyAlerts > 0 && (
        <Link href="/inspections" className="block bg-red-50 border-2 border-red-300 rounded-xl p-4 hover:bg-red-100 transition-colors">
          <div className="flex items-center gap-3">
            <Zap className="w-6 h-6 text-red-600" />
            <div>
              <h3 className="text-sm font-bold text-red-800">비상: 유틸리티 사용량 0 감지 ({kpi.emergencyAlerts}건)</h3>
              <p className="text-xs text-red-700">전기/수도 사용이 없는 호실이 있습니다. 즉시 안전 점검 필요.</p>
            </div>
          </div>
        </Link>
      )}

      {/* KPI Cards - 2 rows */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KPICard title={t('dash.totalUnits')} value={`${kpi.totalUnits}`} sub={`${t('dash.occupied')} ${kpi.occupiedUnits} / ${t('dash.vacant')} ${kpi.totalUnits - kpi.occupiedUnits}`} icon={<Building2 className="w-5 h-5" />} color="blue" />
        <KPICard title={t('dash.occupancy')} value={`${kpi.occupancyRate}%`} sub={`${kpi.occupiedUnits}/${kpi.totalUnits} ${t('dash.units')}`} icon={<Users className="w-5 h-5" />} color="green" />
        <KPICard title={t('dash.revenue')} value={formatPHP(kpi.monthlyRevenue)} sub={formatKRW(kpi.monthlyRevenue)} icon={<TrendingUp className="w-5 h-5" />} color="indigo" />
        <KPICard title={t('dash.expiring')} value={`${kpi.expiringLeases}`} sub={t('dash.within30')} icon={<AlertTriangle className="w-5 h-5" />} color="amber" />
        <KPICard title={t('dash.inspectionOverdue')} value={`${kpi.overdueInspections}`} sub={t('dash.monthlyVisit')} icon={<Shield className="w-5 h-5" />} color="purple" href="/inspections" />
        <KPICard title={t('dash.emergency')} value={`${kpi.emergencyAlerts}`} sub={t('dash.utilityZero')} icon={<Zap className="w-5 h-5" />} color="red" href="/inspections" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 층별 입주 현황 */}
        <div className="bg-white rounded-xl border border-border p-5">
          <h3 className="text-sm font-semibold text-foreground mb-3">{t('dash.floorOccupancy')}</h3>
          <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
            {floorData.slice().reverse().map(f => (
              <div key={f.floor} className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-7 text-right">{f.floor}F</span>
                <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      f.rate === 100 ? 'bg-green-500' : f.rate >= 75 ? 'bg-primary/80' : f.rate >= 50 ? 'bg-yellow-500' : 'bg-red-400'
                    )}
                    style={{ width: `${f.rate}%` }}
                  />
                </div>
                <span className="text-xs font-medium w-14 text-right">{f.occupied}/{f.total} ({f.rate}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* 만기 임박 계약 */}
        <div className="bg-white rounded-xl border border-border p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">{t('dash.expiringLeases')}</h3>
          {expiring.length === 0 ? (
            <p className="text-sm text-muted-foreground">만기 임박 계약이 없습니다.</p>
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto">
              {expiring.slice(0, 10).map(lease => {
                const unit = units.find(u => u.id === lease.unit_id);
                const tenant = tenants.find(t => t.id === lease.tenant_id);
                const dday = getDDay(lease.end_date);
                return (
                  <div key={lease.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="flex items-center gap-3">
                      <DoorOpen className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Unit {unit?.unit_number}</p>
                        <p className="text-xs text-muted-foreground">{tenant?.last_name} {tenant?.first_name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{formatDate(lease.end_date)}</p>
                      <span className={cn('inline-block text-xs font-bold px-2 py-0.5 rounded-full', dday <= 7 ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700')}>
                        D-{dday}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 최근 납부 내역 */}
      <div className="bg-white rounded-xl border border-border p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">{t('dash.recentPayments')}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="pb-2 font-medium text-muted-foreground">호실</th>
                <th className="pb-2 font-medium text-muted-foreground">임차인</th>
                <th className="pb-2 font-medium text-muted-foreground">납부일</th>
                <th className="pb-2 font-medium text-muted-foreground">방법</th>
                <th className="pb-2 font-medium text-muted-foreground text-right">금액 (PHP)</th>
                <th className="pb-2 font-medium text-muted-foreground text-right">금액 (KRW)</th>
                <th className="pb-2 font-medium text-muted-foreground">상태</th>
              </tr>
            </thead>
            <tbody>
              {recentPayments.map(p => {
                const lease = leases.find(l => l.id === p.lease_id);
                const unit = units.find(u => u.id === lease?.unit_id);
                const tenant = tenants.find(t => t.id === lease?.tenant_id);
                const methodLabels: Record<string, string> = { cash: '현금', gcash: 'GCash', bank_transfer: '계좌이체', stablecoin: '🪙 Stable' };
                return (
                  <tr key={p.id} className="border-b border-border/50 last:border-0">
                    <td className="py-2.5">{unit?.unit_number || '-'}</td>
                    <td className="py-2.5">{tenant ? `${tenant.last_name} ${tenant.first_name}` : '-'}</td>
                    <td className="py-2.5">{p.paid_date ? formatDate(p.paid_date) : '-'}</td>
                    <td className="py-2.5">{p.payment_method ? methodLabels[p.payment_method] || p.payment_method : '-'}</td>
                    <td className="py-2.5 text-right font-medium">{formatPHP(p.amount_due)}</td>
                    <td className="py-2.5 text-right text-muted-foreground">{formatKRW(p.amount_due)}</td>
                    <td className="py-2.5">
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getStatusBadgeClass(p.status))}>
                        {p.status === 'paid' ? '완료' : p.status === 'overdue' ? '연체' : '대기'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KPICard({ title, value, sub, icon, color, href }: {
  title: string; value: string; sub: string; icon: React.ReactNode; color: string; href?: string;
}) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
    red: 'bg-red-50 text-red-600',
  };

  const Wrapper = href ? Link : 'div';
  const props = href ? { href } : {};

  return (
    <Wrapper {...props as any} className={cn('bg-white rounded-xl border border-border p-4', href && 'hover:shadow-md transition-shadow cursor-pointer')}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</span>
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', colorMap[color])}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </Wrapper>
  );
}

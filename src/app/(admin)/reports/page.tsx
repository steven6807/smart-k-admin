'use client';

import { useRef } from 'react';
import { BarChart3, TrendingUp, PieChart, Printer, FileDown } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { formatPHP, formatKRW } from '@/lib/utils';

export default function ReportsPage() {
  const payments = useAppStore(s => s.payments);
  const leases = useAppStore(s => s.leases);
  const units = useAppStore(s => s.units);
  const tenants = useAppStore(s => s.tenants);
  const maintenanceRequests = useAppStore(s => s.maintenanceRequests);
  const reportRef = useRef<HTMLDivElement>(null);

  const months = ['2026-02', '2026-03', '2026-04'];
  const monthlyData = months.map(month => {
    const mp = payments.filter(p => p.due_date.startsWith(month));
    const collected = mp.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount_paid || 0), 0);
    const total = mp.reduce((s, p) => s + p.amount_due, 0);
    const overdue = mp.filter(p => p.status === 'overdue').length;
    return { month, collected, total, overdue };
  });

  const occupied = units.filter(u => u.status === 'occupied').length;
  const vacant = units.filter(u => u.status === 'vacant').length;
  const maint = units.filter(u => u.status === 'maintenance').length;
  const totalUnits = units.length;

  const totalRevenue = leases.filter(l => l.status === 'active').reduce((s, l) => s + l.monthly_rent + l.management_fee, 0);
  const estimatedExpenses = totalRevenue * 0.15;
  const noi = totalRevenue - estimatedExpenses;

  // 유형별 통계
  const typeStats = ['3-Room', '4-Room'].map(type => ({
    type,
    total: units.filter(u => u.unit_type === type).length,
    occupied: units.filter(u => u.unit_type === type && u.status === 'occupied').length,
    avgRent: Math.round(units.filter(u => u.unit_type === type).reduce((s, u) => s + u.base_rent, 0) / (units.filter(u => u.unit_type === type).length || 1)),
  }));

  // 결제수단별 통계
  const methodStats = ['bank_transfer', 'gcash', 'cash', 'stablecoin'].map(m => ({
    method: m,
    label: { bank_transfer: '계좌이체', gcash: 'GCash', cash: '현금', stablecoin: '스테이블코인' }[m]!,
    count: leases.filter(l => l.status === 'active' && l.payment_method === m).length,
  }));

  function handlePrint() {
    window.print();
  }

  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-foreground">보고서</h1>
          <p className="text-sm text-muted-foreground mt-1">투자자 리포트 및 수익 분석</p>
        </div>
        <button onClick={handlePrint} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
          <Printer className="w-4 h-4" />PDF / 인쇄
        </button>
      </div>

      {/* Printable Report */}
      <div ref={reportRef} className="print:p-0">
        {/* Print Header (hidden on screen) */}
        <div className="hidden print:block mb-6 pb-4 border-b-2 border-black">
          <h1 className="text-xl font-bold">Aperito Tower - 투자자 월간 리포트</h1>
          <p className="text-sm text-gray-600">SPACE 888 INC. | {today} | Clark Freeport Zone, Pampanga</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 print:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <h3 className="text-sm font-semibold">월 총 수입 (임대+관리)</h3>
            </div>
            <p className="text-2xl font-bold">{formatPHP(totalRevenue)}</p>
            <p className="text-sm text-muted-foreground">{formatKRW(totalRevenue)}</p>
          </div>
          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h3 className="text-sm font-semibold">NOI (순영업소득)</h3>
            </div>
            <p className="text-2xl font-bold">{formatPHP(noi)}</p>
            <p className="text-sm text-muted-foreground">{formatKRW(noi)} (운영비 15% 가정)</p>
          </div>
          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <div className="flex items-center gap-2 mb-3">
              <PieChart className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-semibold">입주율</h3>
            </div>
            <p className="text-2xl font-bold">{Math.round((occupied / totalUnits) * 100)}%</p>
            <p className="text-sm text-muted-foreground">{occupied}/{totalUnits} 세대</p>
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-white rounded-xl border border-border p-5 mt-4 print:border-gray-300">
          <h3 className="text-sm font-semibold mb-4">월별 수납 현황</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 font-medium text-muted-foreground">월</th>
                <th className="text-right py-2 font-medium text-muted-foreground">청구액 (PHP)</th>
                <th className="text-right py-2 font-medium text-muted-foreground">수납액 (PHP)</th>
                <th className="text-right py-2 font-medium text-muted-foreground">수납율</th>
                <th className="text-right py-2 font-medium text-muted-foreground">연체</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map(d => (
                <tr key={d.month} className="border-b border-border/50">
                  <td className="py-2.5 font-medium">{d.month}</td>
                  <td className="py-2.5 text-right">{formatPHP(d.total)}</td>
                  <td className="py-2.5 text-right font-medium text-green-600">{formatPHP(d.collected)}</td>
                  <td className="py-2.5 text-right">{d.total > 0 ? Math.round((d.collected / d.total) * 100) : 0}%</td>
                  <td className="py-2.5 text-right text-red-600">{d.overdue}건</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Bar visualization (screen only) */}
          <div className="mt-4 space-y-2 print:hidden">
            {monthlyData.map(d => (
              <div key={d.month} className="flex items-center gap-3">
                <span className="text-xs w-16 text-muted-foreground">{d.month}</span>
                <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${d.total > 0 ? (d.collected / d.total) * 100 : 0}%` }} />
                </div>
                <span className="text-xs w-10 text-right">{d.total > 0 ? Math.round((d.collected / d.total) * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Unit Type Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 mt-4">
          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <h3 className="text-sm font-semibold mb-3">유닛 타입별 현황</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium text-muted-foreground">유형</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">총</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">입주</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">입주율</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">평균 월세</th>
                </tr>
              </thead>
              <tbody>
                {typeStats.map(t => (
                  <tr key={t.type} className="border-b border-border/50">
                    <td className="py-2 font-medium">{t.type}</td>
                    <td className="py-2 text-right">{t.total}</td>
                    <td className="py-2 text-right">{t.occupied}</td>
                    <td className="py-2 text-right">{Math.round((t.occupied / t.total) * 100)}%</td>
                    <td className="py-2 text-right">{formatPHP(t.avgRent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <h3 className="text-sm font-semibold mb-3">결제수단별 현황</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium text-muted-foreground">결제수단</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">계약 수</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">비율</th>
                </tr>
              </thead>
              <tbody>
                {methodStats.map(m => (
                  <tr key={m.method} className="border-b border-border/50">
                    <td className="py-2 font-medium">{m.label}</td>
                    <td className="py-2 text-right">{m.count}</td>
                    <td className="py-2 text-right">{leases.filter(l => l.status === 'active').length > 0 ? Math.round((m.count / leases.filter(l => l.status === 'active').length) * 100) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Occupancy + Maintenance Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 mt-4">
          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <h3 className="text-sm font-semibold mb-3">호실 현황</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{occupied}</p>
                <p className="text-xs text-green-700">입주</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <p className="text-2xl font-bold text-red-600">{vacant}</p>
                <p className="text-xs text-red-700">공실</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-600">{maint}</p>
                <p className="text-xs text-gray-700">유지보수</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-5 print:border-gray-300">
            <h3 className="text-sm font-semibold mb-3">유지보수 현황</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-xl font-bold text-blue-600">{maintenanceRequests.filter(m => m.status === 'open').length}</p>
                <p className="text-xs text-blue-700">접수 대기</p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg">
                <p className="text-xl font-bold text-yellow-600">{maintenanceRequests.filter(m => m.status === 'in_progress').length}</p>
                <p className="text-xs text-yellow-700">진행중</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-xl font-bold text-green-600">{maintenanceRequests.filter(m => m.status === 'done' || m.status === 'closed').length}</p>
                <p className="text-xs text-green-700">완료</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xl font-bold">{maintenanceRequests.length}</p>
                <p className="text-xs text-muted-foreground">전체</p>
              </div>
            </div>
          </div>
        </div>

        {/* Print Footer */}
        <div className="hidden print:block mt-8 pt-4 border-t border-gray-300 text-xs text-gray-500">
          <p>SPACE 888 INC. | Aperito Tower Investor Report | Generated: {today}</p>
          <p>Confidential - For authorized recipients only</p>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Shield, Zap, Droplets, AlertTriangle, CheckCircle, Clock, Eye, Clipboard, Wrench } from 'lucide-react';
import { useAppStore, getLeaseForUnit, getTenantById } from '@/lib/api/store';
import { formatDate, cn, getStatusBadgeClass } from '@/lib/utils';

type Tab = 'utility' | 'monthly' | 'facility';

export default function InspectionsPage() {
  const units = useAppStore(s => s.units);
  const tenants = useAppStore(s => s.tenants);
  const leases = useAppStore(s => s.leases);
  const utilityChecks = useAppStore(s => s.utilityChecks);
  const monthlyVisits = useAppStore(s => s.monthlyVisits);
  const facilityInspections = useAppStore(s => s.facilityInspections);

  const [tab, setTab] = useState<Tab>('utility');

  const emergencies = utilityChecks.filter(c => c.is_emergency);
  const overdueUnits = units.filter(u => u.status === 'occupied').length - monthlyVisits.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">안전 점검 시스템</h1>
        <p className="text-sm text-muted-foreground mt-1">거주자 안전 및 시설 점검 관리</p>
      </div>

      {/* Alert Banner */}
      {emergencies.length > 0 && (
        <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-red-800">비상 알림: 유틸리티 사용량 0 감지</h3>
            <p className="text-sm text-red-700 mt-1">
              {emergencies.length}개 호실에서 전기/수도 사용량이 감지되지 않았습니다. 즉시 확인이 필요합니다.
            </p>
            <div className="mt-2 space-y-1">
              {emergencies.map(e => {
                const unit = units.find(u => u.id === e.unit_id);
                const lease = getLeaseForUnit(leases,e.unit_id);
                const tenant = lease ? getTenantById(tenants,lease.tenant_id) : null;
                return (
                  <p key={e.id} className="text-xs text-red-700">
                    Unit {unit?.unit_number} · {tenant ? `${tenant.last_name} ${tenant.first_name}` : '미상'} · 점검일: {e.check_date}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-yellow-500" />
            <span className="text-xs font-medium text-muted-foreground">유틸리티 체크 (15일)</span>
          </div>
          <p className="text-xl font-bold">{utilityChecks.length / 2}세대</p>
          <p className="text-xs text-red-600 mt-1">{emergencies.length}건 비상</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-medium text-muted-foreground">월간 방문 점검</span>
          </div>
          <p className="text-xl font-bold">{monthlyVisits.length}세대 완료</p>
          <p className="text-xs text-yellow-600 mt-1">{overdueUnits > 0 ? `${overdueUnits}세대 미완료` : '전체 완료'}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-2">
            <Wrench className="w-4 h-4 text-purple-500" />
            <span className="text-xs font-medium text-muted-foreground">시설 점검 (분기)</span>
          </div>
          <p className="text-xl font-bold">{facilityInspections.length}건</p>
          <p className="text-xs text-muted-foreground mt-1">후속조치 {facilityInspections.filter(f => f.follow_up_required).length}건</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-muted p-1 rounded-lg">
        {([
          { key: 'utility' as Tab, label: '유틸리티 모니터링', icon: Zap },
          { key: 'monthly' as Tab, label: '월간 방문 점검', icon: Eye },
          { key: 'facility' as Tab, label: '시설 점검', icon: Wrench },
        ]).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors flex-1 justify-center',
              tab === t.key ? 'bg-white text-foreground font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'utility' && <UtilityTab />}
      {tab === 'monthly' && <MonthlyTab />}
      {tab === 'facility' && <FacilityTab />}
    </div>
  );
}

function UtilityTab() {
  const units = useAppStore(s => s.units);
  const leases = useAppStore(s => s.leases);
  const tenants = useAppStore(s => s.tenants);
  const utilityChecks = useAppStore(s => s.utilityChecks);
  const latestDate = utilityChecks.length > 0 ? utilityChecks.reduce((max, c) => c.check_date > max ? c.check_date : max, '') : '';
  const latestChecks = utilityChecks.filter(c => c.check_date === latestDate);

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/30">
        <h3 className="text-sm font-semibold">전기/수도 사용량 모니터링 (15일 주기)</h3>
        <p className="text-xs text-muted-foreground">최근 체크: 2026-04-01 · 사용량 0 = 비상 상황</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2 font-medium text-muted-foreground">호실</th>
              <th className="text-left px-4 py-2 font-medium text-muted-foreground">임차인</th>
              <th className="text-right px-4 py-2 font-medium text-muted-foreground">전기 (kWh)</th>
              <th className="text-right px-4 py-2 font-medium text-muted-foreground">수도 (m³)</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">상태</th>
            </tr>
          </thead>
          <tbody>
            {latestChecks.map(check => {
              const unit = units.find(u => u.id === check.unit_id);
              const lease = getLeaseForUnit(leases,check.unit_id);
              const tenant = lease ? getTenantById(tenants,lease.tenant_id) : null;
              return (
                <tr key={check.id} className={cn('border-t border-border', check.is_emergency ? 'bg-red-50' : '')}>
                  <td className="px-4 py-2.5 font-medium">{unit?.unit_number}</td>
                  <td className="px-4 py-2.5">{tenant ? `${tenant.last_name} ${tenant.first_name}` : '-'}</td>
                  <td className={cn('px-4 py-2.5 text-right', check.electricity_kwh === 0 ? 'text-red-600 font-bold' : '')}>{check.electricity_kwh}</td>
                  <td className={cn('px-4 py-2.5 text-right', check.water_m3 === 0 ? 'text-red-600 font-bold' : '')}>{check.water_m3}</td>
                  <td className="px-4 py-2.5 text-center">
                    {check.is_emergency ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                        <AlertTriangle className="w-3 h-3" /> 비상
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700">
                        <CheckCircle className="w-3 h-3" /> 정상
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MonthlyTab() {
  const units = useAppStore(s => s.units);
  const monthlyVisits = useAppStore(s => s.monthlyVisits);
  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/30">
        <h3 className="text-sm font-semibold">월간 방문 점검 현황 (월 1회)</h3>
        <p className="text-xs text-muted-foreground">거주자 안녕 확인 + 체크리스트 작성</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2 font-medium text-muted-foreground">호실</th>
              <th className="text-left px-4 py-2 font-medium text-muted-foreground">점검일</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">재실</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">건강</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">청결</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">파손없음</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">화재감지기</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">인원준수</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">실거주</th>
            </tr>
          </thead>
          <tbody>
            {monthlyVisits.map(visit => {
              const unit = units.find(u => u.id === visit.unit_id);
              const cl = visit.checklist;
              return (
                <tr key={visit.id} className="border-t border-border">
                  <td className="px-4 py-2.5 font-medium">{unit?.unit_number}</td>
                  <td className="px-4 py-2.5">{formatDate(visit.visit_date)}</td>
                  <td className="px-4 py-2.5 text-center">{visit.resident_present ? '✅' : '❌'}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={cn('text-xs', visit.resident_condition === 'good' ? 'text-green-600' : 'text-yellow-600')}>
                      {visit.resident_condition === 'good' ? '양호' : '주의'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-center">{cl.unit_clean ? '✅' : '⚠️'}</td>
                  <td className="px-4 py-2.5 text-center">{cl.no_damage ? '✅' : '⚠️'}</td>
                  <td className="px-4 py-2.5 text-center">{cl.smoke_detector_ok ? '✅' : '❌'}</td>
                  <td className="px-4 py-2.5 text-center">
                    {cl.occupant_count_ok ? '✅' : <span className="text-red-600 font-bold">초과</span>}
                  </td>
                  <td className="px-4 py-2.5 text-center text-xs">{cl.actual_occupants}명</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FacilityTab() {
  const units = useAppStore(s => s.units);
  const facilityInspections = useAppStore(s => s.facilityInspections);
  const statusLabels = { pass: '통과', minor_issues: '경미한 문제', major_issues: '중대한 문제' };
  const statusColors = { pass: 'bg-green-100 text-green-700', minor_issues: 'bg-yellow-100 text-yellow-700', major_issues: 'bg-red-100 text-red-700' };

  return (
    <div className="space-y-4">
      <div className="px-1 py-1">
        <p className="text-xs text-muted-foreground">3~6개월 단위 심층 시설 점검 · 디지털 서명 관리</p>
      </div>
      {facilityInspections.map(insp => {
        const unit = units.find(u => u.id === insp.unit_id);
        const issues = Object.entries(insp.items)
          .filter(([k, v]) => k.endsWith('_ok') && v === false)
          .map(([k]) => k.replace('_ok', ''));

        return (
          <div key={insp.id} className="bg-white rounded-xl border border-border p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold">Unit {unit?.unit_number} · {insp.inspection_type === 'quarterly' ? '분기 점검' : '반기 점검'}</h3>
                <p className="text-xs text-muted-foreground">{formatDate(insp.inspection_date)} · 점검자: {insp.inspector}</p>
              </div>
              <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', statusColors[insp.overall_status])}>
                {statusLabels[insp.overall_status]}
              </span>
            </div>

            {/* Checklist Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {([
                ['plumbing', '배관'], ['electrical', '전기'], ['walls_ceiling', '벽/천장'], ['floor', '바닥'],
                ['windows_doors', '창문/문'], ['ac', '에어컨'], ['water_heater', '온수기'], ['fire_safety', '소방'],
              ] as const).map(([key, label]) => {
                const ok = insp.items[`${key}_ok` as keyof typeof insp.items];
                const note = insp.items[`${key}_notes` as keyof typeof insp.items];
                return (
                  <div key={key} className={cn('p-2 rounded-lg text-center text-xs', ok ? 'bg-green-50' : 'bg-red-50')}>
                    <span className={ok ? 'text-green-700' : 'text-red-700'}>
                      {ok ? '✅' : '❌'} {label}
                    </span>
                    {note && <p className="text-[10px] text-red-600 mt-0.5">{String(note)}</p>}
                  </div>
                );
              })}
            </div>

            {insp.follow_up_required && (
              <div className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-50 rounded-lg px-3 py-2">
                <Clock className="w-3 h-3" />
                후속 조치 예정: {insp.follow_up_date}
              </div>
            )}

            <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
              <span className="text-xs text-muted-foreground">
                서명: {insp.tenant_signature ? '임차인 ✅' : '임차인 ⏳'} · {insp.manager_signature ? '관리자 ✅' : '관리자 ⏳'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Unit, Tenant, Lease, Payment, MaintenanceRequest, UtilityCheck, MonthlyVisit, FacilityInspection, Building, Notice, ParkingRecord, AuditLog } from '@/lib/types';
import { buildings as seedBuildings, units as seedUnits, tenants as seedTenants, leases as seedLeases, payments as seedPayments, maintenanceRequests as seedMaintenance, utilityChecks as seedUtilityChecks, monthlyVisits as seedMonthlyVisits, facilityInspections as seedFacilityInspections } from '@/lib/mock-data';

interface AppState {
  // Data
  buildings: Building[];
  units: Unit[];
  tenants: Tenant[];
  leases: Lease[];
  payments: Payment[];
  maintenanceRequests: MaintenanceRequest[];
  utilityChecks: UtilityCheck[];
  monthlyVisits: MonthlyVisit[];
  facilityInspections: FacilityInspection[];
  notices: Notice[];
  parkingRecords: ParkingRecord[];
  auditLogs: AuditLog[];
  _initialized: boolean;

  // Units
  updateUnit: (id: string, data: Partial<Unit>) => void;

  // Tenants
  addTenant: (tenant: Tenant) => void;
  updateTenant: (id: string, data: Partial<Tenant>) => void;

  // Leases
  addLease: (lease: Lease) => void;
  updateLease: (id: string, data: Partial<Lease>) => void;
  terminateLease: (id: string, reason: string) => void;
  renewLease: (id: string, newEndDate: string) => void;

  // Payments
  confirmPayment: (id: string, method: string, referenceNo?: string) => void;

  // Maintenance
  addMaintenanceRequest: (req: MaintenanceRequest) => void;
  updateMaintenanceRequest: (id: string, data: Partial<MaintenanceRequest>) => void;

  // Inspections
  addUtilityCheck: (check: UtilityCheck) => void;
  addMonthlyVisit: (visit: MonthlyVisit) => void;

  // Notices
  addNotice: (notice: Notice) => void;
  deleteNotice: (id: string) => void;
  togglePinNotice: (id: string) => void;

  // Parking
  addParkingRecord: (record: ParkingRecord) => void;
  updateParkingStatus: (id: string, status: ParkingRecord['status']) => void;

  // Audit
  addAuditLog: (log: Omit<AuditLog, 'id' | 'created_at'>) => void;

  // Reset
  resetToSeed: () => void;
}

function seedData() {
  return {
    buildings: seedBuildings,
    units: seedUnits,
    tenants: seedTenants,
    leases: seedLeases,
    payments: seedPayments,
    maintenanceRequests: seedMaintenance,
    utilityChecks: seedUtilityChecks,
    monthlyVisits: seedMonthlyVisits,
    facilityInspections: seedFacilityInspections,
    notices: [
      { id: 'n1', title: '4월 정기 방역 안내', content: '4월 20일(토) 오전 10시~12시 전체 방역이 실시됩니다. 외출을 권장드립니다.', category: 'maintenance', target: 'all', is_pinned: true, author: 'Admin', created_at: '2026-04-10' },
      { id: 'n2', title: '엘리베이터 정기 점검', content: '4월 18일(수) 오후 2시~4시 1호기 엘리베이터 점검으로 운행이 중단됩니다.', category: 'maintenance', target: 'all', is_pinned: false, author: 'Admin', created_at: '2026-04-08' },
      { id: 'n3', title: '주차장 이용 규정 변경', content: '5월 1일부터 방문 차량 사전 등록제가 시행됩니다. 앱을 통해 미리 등록해주세요.', category: 'general', target: 'all', is_pinned: false, author: 'Admin', created_at: '2026-04-05' },
    ] as Notice[],
    parkingRecords: [
      { id: 'pk1', unit_id: 'u3', visitor_name: '김철수', vehicle_number: '12가 3456', vehicle_type: 'car', purpose: '가족 방문', registered_by: 'Admin', entry_time: '2026-04-14T10:00', status: 'entered', created_at: '2026-04-14' },
      { id: 'pk2', unit_id: 'u10', visitor_name: '이영희', vehicle_number: '34나 7890', vehicle_type: 'car', purpose: '택배 수령', registered_by: 'Admin', entry_time: '2026-04-14T09:30', exit_time: '2026-04-14T10:15', status: 'exited', created_at: '2026-04-14' },
    ] as ParkingRecord[],
    auditLogs: [] as AuditLog[],
    _initialized: true,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...seedData(),

      // === Units ===
      updateUnit: (id, data) => set(s => ({
        units: s.units.map(u => u.id === id ? { ...u, ...data, updated_at: new Date().toISOString().split('T')[0] } : u),
      })),

      // === Tenants ===
      addTenant: (tenant) => set(s => ({ tenants: [...s.tenants, tenant] })),
      updateTenant: (id, data) => set(s => ({
        tenants: s.tenants.map(t => t.id === id ? { ...t, ...data } : t),
      })),

      // === Leases ===
      addLease: (lease) => set(s => ({
        leases: [...s.leases, lease],
        // 호실 상태를 occupied로 변경
        units: s.units.map(u => u.id === lease.unit_id ? { ...u, status: 'occupied' as const } : u),
      })),

      updateLease: (id, data) => set(s => ({
        leases: s.leases.map(l => l.id === id ? { ...l, ...data, updated_at: new Date().toISOString().split('T')[0] } : l),
      })),

      terminateLease: (id, reason) => set(s => {
        const lease = s.leases.find(l => l.id === id);
        const today = new Date().toISOString().split('T')[0];
        return {
          leases: s.leases.map(l => l.id === id ? {
            ...l, status: 'terminated' as const, termination_date: today, termination_reason: reason, updated_at: today,
          } : l),
          // 호실 상태를 vacant으로 변경
          units: lease ? s.units.map(u => u.id === lease.unit_id ? { ...u, status: 'vacant' as const } : u) : s.units,
        };
      }),

      renewLease: (id, newEndDate) => set(s => {
        const today = new Date().toISOString().split('T')[0];
        return {
          leases: s.leases.map(l => l.id === id ? {
            ...l, end_date: newEndDate, updated_at: today,
          } : l),
        };
      }),

      // === Payments ===
      confirmPayment: (id, method, referenceNo) => set(s => {
        const today = new Date().toISOString().split('T')[0];
        return {
          payments: s.payments.map(p => p.id === id ? {
            ...p,
            status: 'paid' as const,
            paid_date: today,
            amount_paid: p.amount_due,
            payment_method: method as Payment['payment_method'],
            reference_no: referenceNo || `REF${Date.now()}`,
          } : p),
        };
      }),

      // === Maintenance ===
      addMaintenanceRequest: (req) => set(s => ({
        maintenanceRequests: [...s.maintenanceRequests, req],
      })),

      updateMaintenanceRequest: (id, data) => set(s => ({
        maintenanceRequests: s.maintenanceRequests.map(m => m.id === id ? { ...m, ...data, updated_at: new Date().toISOString().split('T')[0] } : m),
      })),

      // === Inspections ===
      addUtilityCheck: (check) => set(s => ({
        utilityChecks: [...s.utilityChecks, check],
      })),

      addMonthlyVisit: (visit) => set(s => ({
        monthlyVisits: [...s.monthlyVisits, visit],
      })),

      // === Notices ===
      addNotice: (notice) => set(s => ({ notices: [notice, ...s.notices] })),
      deleteNotice: (id) => set(s => ({ notices: s.notices.filter(n => n.id !== id) })),
      togglePinNotice: (id) => set(s => ({
        notices: s.notices.map(n => n.id === id ? { ...n, is_pinned: !n.is_pinned } : n),
      })),

      // === Parking ===
      addParkingRecord: (record) => set(s => ({ parkingRecords: [record, ...s.parkingRecords] })),
      updateParkingStatus: (id, status) => set(s => {
        const now = new Date().toISOString().slice(0, 16);
        return {
          parkingRecords: s.parkingRecords.map(p => p.id === id ? {
            ...p, status,
            entry_time: status === 'entered' && !p.entry_time ? now : p.entry_time,
            exit_time: status === 'exited' ? now : p.exit_time,
          } : p),
        };
      }),

      // === Audit ===
      addAuditLog: (log) => set(s => ({
        auditLogs: [{ ...log, id: `al_${Date.now()}`, created_at: new Date().toISOString() }, ...s.auditLogs],
      })),

      // === Reset ===
      resetToSeed: () => set(seedData()),
    }),
    {
      name: 'smart-k-data',
      version: 1,
    }
  )
);

// === 파생 데이터 헬퍼 (store 외부에서 사용) ===
export function getLeaseForUnit(units: Lease[], unitId: string) {
  return units.find(l => l.unit_id === unitId && l.status === 'active');
}

export function getTenantById(tenants: Tenant[], tenantId: string) {
  return tenants.find(t => t.id === tenantId);
}

export function getExpiringLeases(leases: Lease[], days: number = 30) {
  const today = new Date();
  const limit = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  return leases.filter(l => {
    const end = new Date(l.end_date);
    return l.status === 'active' && end >= today && end <= limit;
  });
}

export function getDashboardKPI(state: Pick<AppState, 'units' | 'leases' | 'utilityChecks' | 'monthlyVisits'>) {
  const { units, leases, utilityChecks, monthlyVisits } = state;
  const totalUnits = units.length;
  const occupiedUnits = units.filter(u => u.status === 'occupied').length;
  const occupancyRate = Math.round((occupiedUnits / totalUnits) * 100);
  const monthlyRevenue = leases
    .filter(l => l.status === 'active')
    .reduce((sum, l) => sum + l.monthly_rent + l.management_fee, 0);
  const expiringLeases = getExpiringLeases(leases, 30).length;
  const emergencyAlerts = utilityChecks.filter(c => c.is_emergency).length;

  const today = new Date();
  const occupiedUnitIds = new Set(units.filter(u => u.status === 'occupied').map(u => u.id));
  const inspectedIds = new Set(monthlyVisits.filter(v => {
    const diff = (today.getTime() - new Date(v.visit_date).getTime()) / (1000 * 60 * 60 * 24);
    return diff <= 35;
  }).map(v => v.unit_id));
  const overdueInspections = [...occupiedUnitIds].filter(id => !inspectedIds.has(id)).length;

  return { totalUnits, occupiedUnits, occupancyRate, monthlyRevenue, expiringLeases, emergencyAlerts, overdueInspections };
}

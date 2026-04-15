'use client';

import { create } from 'zustand';
import { Unit, Tenant, Lease, Payment, MaintenanceRequest, UtilityCheck, MonthlyVisit, FacilityInspection, Building, Notice, ParkingRecord, AuditLog } from '@/lib/types';
import { buildings as seedBuildings, units as seedUnits, tenants as seedTenants, leases as seedLeases, payments as seedPayments, maintenanceRequests as seedMaintenance, utilityChecks as seedUtilityChecks, monthlyVisits as seedMonthlyVisits, facilityInspections as seedFacilityInspections } from '@/lib/mock-data';
import * as db from './supabase-sync';

interface AppState {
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
  _loaded: boolean;

  // Init
  loadFromSupabase: () => Promise<void>;
  seedIfEmpty: () => Promise<void>;

  // Units
  updateUnit: (id: string, data: Partial<Unit>) => void;

  // Tenants
  addTenant: (tenant: Tenant) => void;

  // Leases
  addLease: (lease: Lease) => void;
  renewLease: (id: string, newEndDate: string) => void;
  terminateLease: (id: string, reason: string) => void;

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

  // Refresh
  refresh: () => Promise<void>;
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
      { id: 'n1', title: '4월 정기 방역 안내', content: '4월 20일(토) 오전 10시~12시 전체 방역이 실시됩니다.', category: 'maintenance', target: 'all', is_pinned: true, author: 'Admin', created_at: '2026-04-10' },
      { id: 'n2', title: '엘리베이터 정기 점검', content: '4월 18일(수) 오후 2시~4시 1호기 엘리베이터 점검으로 운행이 중단됩니다.', category: 'maintenance', target: 'all', is_pinned: false, author: 'Admin', created_at: '2026-04-08' },
    ] as Notice[],
    parkingRecords: [
      { id: 'pk1', unit_id: 'u3', visitor_name: '김철수', vehicle_number: '12가 3456', vehicle_type: 'car', purpose: '가족 방문', registered_by: 'Admin', entry_time: '2026-04-14T10:00', status: 'entered', created_at: '2026-04-14' },
    ] as ParkingRecord[],
    auditLogs: [] as AuditLog[],
  };
}

export const useAppStore = create<AppState>()((set, get) => ({
  buildings: seedBuildings,
  units: [],
  tenants: [],
  leases: [],
  payments: [],
  maintenanceRequests: [],
  utilityChecks: [],
  monthlyVisits: seedMonthlyVisits, // keep local for now (no DB table with full schema)
  facilityInspections: seedFacilityInspections, // keep local
  notices: [],
  parkingRecords: [],
  auditLogs: [],
  _loaded: false,

  // === Load from Supabase ===
  loadFromSupabase: async () => {
    try {
      const data = await db.fetchAllData();
      set({
        units: data.units.length > 0 ? data.units : seedUnits,
        tenants: data.tenants.length > 0 ? data.tenants : seedTenants,
        leases: data.leases.length > 0 ? data.leases : seedLeases,
        payments: data.payments.length > 0 ? data.payments : seedPayments,
        maintenanceRequests: data.maintenanceRequests.length > 0 ? data.maintenanceRequests : seedMaintenance,
        notices: data.notices.length > 0 ? data.notices : [],
        parkingRecords: data.parkingRecords,
        utilityChecks: data.utilityChecks.length > 0 ? data.utilityChecks : seedUtilityChecks,
        auditLogs: data.auditLogs,
        _loaded: true,
      });
    } catch (e) {
      console.error('Failed to load from Supabase, using seed data:', e);
      const s = seedData();
      set({ ...s, _loaded: true });
    }
  },

  // === Seed DB if empty ===
  seedIfEmpty: async () => {
    const s = seedData();
    const seeded = await db.seedDatabase({
      units: seedUnits,
      tenants: seedTenants,
      leases: seedLeases,
      payments: seedPayments,
      maintenanceRequests: seedMaintenance,
      notices: s.notices,
      parkingRecords: s.parkingRecords,
      utilityChecks: seedUtilityChecks,
    });
    if (seeded) {
      await get().loadFromSupabase();
    }
  },

  // === Units ===
  updateUnit: (id, data) => {
    set(s => ({ units: s.units.map(u => u.id === id ? { ...u, ...data } : u) }));
    db.dbUpdateUnit(id, data);
  },

  // === Tenants ===
  addTenant: (tenant) => {
    set(s => ({ tenants: [...s.tenants, tenant] }));
    db.dbAddTenant(tenant);
  },

  // === Leases ===
  addLease: (lease) => {
    set(s => ({
      leases: [...s.leases, lease],
      units: s.units.map(u => u.id === lease.unit_id ? { ...u, status: 'occupied' as const } : u),
    }));
    db.dbAddLease(lease);
  },

  renewLease: (id, newEndDate) => {
    set(s => ({ leases: s.leases.map(l => l.id === id ? { ...l, end_date: newEndDate } : l) }));
    db.dbRenewLease(id, newEndDate);
  },

  terminateLease: (id, reason) => {
    const lease = get().leases.find(l => l.id === id);
    const today = new Date().toISOString().split('T')[0];
    set(s => ({
      leases: s.leases.map(l => l.id === id ? { ...l, status: 'terminated' as const, termination_date: today, termination_reason: reason } : l),
      units: lease ? s.units.map(u => u.id === lease.unit_id ? { ...u, status: 'vacant' as const } : u) : s.units,
    }));
    if (lease) db.dbTerminateLease(id, reason, lease.unit_id);
  },

  // === Payments ===
  confirmPayment: (id, method, referenceNo) => {
    const today = new Date().toISOString().split('T')[0];
    const ref = referenceNo || `REF${Date.now()}`;
    set(s => ({
      payments: s.payments.map(p => p.id === id ? { ...p, status: 'paid' as const, paid_date: today, amount_paid: p.amount_due, payment_method: method as Payment['payment_method'], reference_no: ref } : p),
    }));
    db.dbConfirmPayment(id, method, ref);
  },

  // === Maintenance ===
  addMaintenanceRequest: (req) => {
    set(s => ({ maintenanceRequests: [req, ...s.maintenanceRequests] }));
    db.dbAddMaintenance(req);
  },

  updateMaintenanceRequest: (id, data) => {
    set(s => ({ maintenanceRequests: s.maintenanceRequests.map(m => m.id === id ? { ...m, ...data } : m) }));
    db.dbUpdateMaintenance(id, data);
  },

  // === Inspections ===
  addUtilityCheck: (check) => set(s => ({ utilityChecks: [...s.utilityChecks, check] })),
  addMonthlyVisit: (visit) => set(s => ({ monthlyVisits: [...s.monthlyVisits, visit] })),

  // === Notices ===
  addNotice: (notice) => {
    set(s => ({ notices: [notice, ...s.notices] }));
    db.dbAddNotice(notice);
  },
  deleteNotice: (id) => {
    set(s => ({ notices: s.notices.filter(n => n.id !== id) }));
    db.dbDeleteNotice(id);
  },
  togglePinNotice: (id) => {
    const notice = get().notices.find(n => n.id === id);
    set(s => ({ notices: s.notices.map(n => n.id === id ? { ...n, is_pinned: !n.is_pinned } : n) }));
    if (notice) db.dbTogglePinNotice(id, notice.is_pinned);
  },

  // === Parking ===
  addParkingRecord: (record) => {
    set(s => ({ parkingRecords: [record, ...s.parkingRecords] }));
    db.dbAddParking(record);
  },
  updateParkingStatus: (id, status) => {
    const now = new Date().toISOString().slice(0, 16);
    set(s => ({
      parkingRecords: s.parkingRecords.map(p => p.id === id ? {
        ...p, status, entry_time: status === 'entered' && !p.entry_time ? now : p.entry_time, exit_time: status === 'exited' ? now : p.exit_time,
      } : p),
    }));
    db.dbUpdateParkingStatus(id, status);
  },

  // === Audit ===
  addAuditLog: (log) => {
    const full = { ...log, id: `al_${Date.now()}`, created_at: new Date().toISOString() };
    set(s => ({ auditLogs: [full, ...s.auditLogs] }));
    db.dbAddAuditLog(log);
  },

  // === Refresh ===
  refresh: async () => {
    await get().loadFromSupabase();
  },
}));

// === 파생 데이터 헬퍼 ===
export function getLeaseForUnit(leases: Lease[], unitId: string) {
  return leases.find(l => l.unit_id === unitId && l.status === 'active');
}
export function getTenantById(tenants: Tenant[], tenantId: string) {
  return tenants.find(t => t.id === tenantId);
}
export function getExpiringLeases(leases: Lease[], days: number = 30) {
  const today = new Date();
  const limit = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  return leases.filter(l => { const end = new Date(l.end_date); return l.status === 'active' && end >= today && end <= limit; });
}
export function getDashboardKPI(state: Pick<AppState, 'units' | 'leases' | 'utilityChecks' | 'monthlyVisits'>) {
  const { units, leases, utilityChecks, monthlyVisits } = state;
  const totalUnits = units.length;
  const occupiedUnits = units.filter(u => u.status === 'occupied').length;
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;
  const monthlyRevenue = leases.filter(l => l.status === 'active').reduce((sum, l) => sum + l.monthly_rent + l.management_fee, 0);
  const expiringLeases = getExpiringLeases(leases, 30).length;
  const emergencyAlerts = utilityChecks.filter(c => c.is_emergency).length;
  const today = new Date();
  const occupiedIds = new Set(units.filter(u => u.status === 'occupied').map(u => u.id));
  const inspectedIds = new Set(monthlyVisits.filter(v => { const d = (today.getTime() - new Date(v.visit_date).getTime()) / 86400000; return d <= 35; }).map(v => v.unit_id));
  const overdueInspections = [...occupiedIds].filter(id => !inspectedIds.has(id)).length;
  return { totalUnits, occupiedUnits, occupancyRate, monthlyRevenue, expiringLeases, emergencyAlerts, overdueInspections };
}

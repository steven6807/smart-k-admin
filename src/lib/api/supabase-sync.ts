'use client';

import { supabase } from '@/lib/supabase';
import { Unit, Tenant, Lease, Payment, MaintenanceRequest, Notice, ParkingRecord, UtilityCheck, MonthlyVisit, FacilityInspection, AuditLog } from '@/lib/types';

// === FETCH ALL DATA ===
export async function fetchAllData() {
  const [units, tenants, leases, payments, maintenance, notices, parking, utilityChecks, auditLogs] = await Promise.all([
    supabase.from('units').select('*').order('floor', { ascending: true }),
    supabase.from('tenants').select('*'),
    supabase.from('leases').select('*'),
    supabase.from('payments').select('*').order('due_date', { ascending: false }),
    supabase.from('maintenance_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('notices').select('*').order('created_at', { ascending: false }),
    supabase.from('parking_records').select('*').order('created_at', { ascending: false }),
    supabase.from('utility_checks').select('*').order('check_date', { ascending: false }),
    supabase.from('audit_logs').select('*').order('created_at', { ascending: false }),
  ]);

  return {
    units: (units.data || []) as Unit[],
    tenants: (tenants.data || []) as Tenant[],
    leases: (leases.data || []) as Lease[],
    payments: (payments.data || []) as Payment[],
    maintenanceRequests: (maintenance.data || []) as MaintenanceRequest[],
    notices: (notices.data || []) as Notice[],
    parkingRecords: (parking.data || []) as ParkingRecord[],
    utilityChecks: (utilityChecks.data || []) as UtilityCheck[],
    auditLogs: (auditLogs.data || []) as AuditLog[],
  };
}

// === UNIT ===
export async function dbUpdateUnit(id: string, data: Partial<Unit>) {
  await supabase.from('units').update({ ...data, updated_at: new Date().toISOString().split('T')[0] }).eq('id', id);
}

// === TENANT ===
export async function dbAddTenant(tenant: Tenant) {
  await supabase.from('tenants').insert(tenant);
}

// === LEASE ===
export async function dbAddLease(lease: Lease) {
  await supabase.from('leases').insert(lease);
  await supabase.from('units').update({ status: 'occupied' }).eq('id', lease.unit_id);
}

export async function dbRenewLease(id: string, newEndDate: string) {
  await supabase.from('leases').update({ end_date: newEndDate, updated_at: new Date().toISOString().split('T')[0] }).eq('id', id);
}

export async function dbTerminateLease(id: string, reason: string, unitId: string) {
  const today = new Date().toISOString().split('T')[0];
  await supabase.from('leases').update({ status: 'terminated', termination_date: today, termination_reason: reason, updated_at: today }).eq('id', id);
  await supabase.from('units').update({ status: 'vacant' }).eq('id', unitId);
}

// === PAYMENT ===
export async function dbConfirmPayment(id: string, method: string, referenceNo: string) {
  const today = new Date().toISOString().split('T')[0];
  await supabase.from('payments').update({ status: 'paid', paid_date: today, amount_paid: undefined, payment_method: method, reference_no: referenceNo }).eq('id', id);
  // amount_paid needs special handling - fetch first
  const { data } = await supabase.from('payments').select('amount_due').eq('id', id).single();
  if (data) {
    await supabase.from('payments').update({ amount_paid: data.amount_due }).eq('id', id);
  }
}

// === MAINTENANCE ===
export async function dbAddMaintenance(req: MaintenanceRequest) {
  await supabase.from('maintenance_requests').insert(req);
}

export async function dbUpdateMaintenance(id: string, data: Partial<MaintenanceRequest>) {
  await supabase.from('maintenance_requests').update({ ...data, updated_at: new Date().toISOString().split('T')[0] }).eq('id', id);
}

// === NOTICE ===
export async function dbAddNotice(notice: Notice) {
  await supabase.from('notices').insert(notice);
}

export async function dbDeleteNotice(id: string) {
  await supabase.from('notices').delete().eq('id', id);
}

export async function dbTogglePinNotice(id: string, currentPinned: boolean) {
  await supabase.from('notices').update({ is_pinned: !currentPinned }).eq('id', id);
}

// === PARKING ===
export async function dbAddParking(record: ParkingRecord) {
  await supabase.from('parking_records').insert(record);
}

export async function dbUpdateParkingStatus(id: string, status: string) {
  const now = new Date().toISOString().slice(0, 16);
  const update: Record<string, unknown> = { status };
  if (status === 'entered') update.entry_time = now;
  if (status === 'exited') update.exit_time = now;
  await supabase.from('parking_records').update(update).eq('id', id);
}

// === AUDIT ===
export async function dbAddAuditLog(log: Omit<AuditLog, 'id' | 'created_at'>) {
  await supabase.from('audit_logs').insert({ ...log, id: `al_${Date.now()}`, created_at: new Date().toISOString() });
}

// === SEED DATA ===
export async function seedDatabase(mockData: {
  units: Unit[]; tenants: Tenant[]; leases: Lease[]; payments: Payment[];
  maintenanceRequests: MaintenanceRequest[]; notices: Notice[]; parkingRecords: ParkingRecord[];
  utilityChecks: UtilityCheck[];
}) {
  // Check if data already exists
  const { count } = await supabase.from('units').select('*', { count: 'exact', head: true });
  if (count && count > 0) return false; // Already seeded

  // Insert in order (respecting foreign keys)
  await supabase.from('units').insert(mockData.units);
  await supabase.from('tenants').insert(mockData.tenants);
  await supabase.from('leases').insert(mockData.leases);
  await supabase.from('payments').insert(mockData.payments);
  await supabase.from('maintenance_requests').insert(mockData.maintenanceRequests);
  await supabase.from('notices').insert(mockData.notices);
  await supabase.from('parking_records').insert(mockData.parkingRecords);
  await supabase.from('utility_checks').insert(mockData.utilityChecks);

  return true;
}

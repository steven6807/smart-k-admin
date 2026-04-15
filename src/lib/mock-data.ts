import { Building, Unit, Tenant, Lease, Payment, MaintenanceRequest, UtilityCheck, MonthlyVisit, FacilityInspection } from './types';

// ============================================================
// Aperito Tower - 76세대 / 25층
// ============================================================
// 1F: 4-Room x 2 = 2세대
// 3F~15F (13층): 3-Room x 2 + 4-Room x 2~4 (평균 4~5세대/층)
//   3F~13F (11층): 3R x2 + 4R x2 = 4세대/층 = 44세대
//   14F~15F (2층): 3R x2 + 4R x3 = 5세대/층 = 10세대
// 16F~24F (9층): 4-Room x 2 (테라스 구조) = 18세대
// 25F: 4-Room x 2 (높은 천장) = 2세대
// 합계: 2 + 44 + 10 + 18 + 2 = 76세대
// ============================================================

export const TOTAL_FLOORS = 25;

export const buildings: Building[] = [
  {
    id: 'b1',
    name: 'Aperito Tower',
    address: 'Clark Freeport Zone, Pampanga, Philippines',
    zone: 'Clark Freeport Zone',
    total_floors: 25,
    total_units: 76,
    build_year: 2023,
    amenities: { pool: true, gym: true, parking: true, security: true, cctv: true, lounge: true, concierge: true },
    manager_id: 'u1',
    status: 'active',
    created_at: '2023-01-01',
    updated_at: '2026-04-01',
  },
];

// seeded random
let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

// 층별 유닛 배치 정의
interface FloorSpec {
  floor: number;
  units: Array<{
    type: Unit['unit_type'];
    area: number;
    rent: number;
    deposit: number;
    mgmt: number;
    maxOcc: number;
    note?: string;
  }>;
}

function buildFloorSpecs(): FloorSpec[] {
  const specs: FloorSpec[] = [];

  // 1F: 4-Room x 2
  specs.push({
    floor: 1,
    units: [
      { type: '4-Room', area: 120, rent: 55000, deposit: 110000, mgmt: 5000, maxOcc: 6 },
      { type: '4-Room', area: 120, rent: 55000, deposit: 110000, mgmt: 5000, maxOcc: 6 },
    ],
  });

  // 2F: 없음 (로비/공용시설)

  // 3F~13F: 3-Room x 2 + 4-Room x 2 = 4세대/층
  for (let f = 3; f <= 13; f++) {
    specs.push({
      floor: f,
      units: [
        { type: '3-Room', area: 85, rent: 35000, deposit: 70000, mgmt: 4000, maxOcc: 4 },
        { type: '3-Room', area: 85, rent: 35000, deposit: 70000, mgmt: 4000, maxOcc: 4 },
        { type: '4-Room', area: 110, rent: 50000, deposit: 100000, mgmt: 5000, maxOcc: 6 },
        { type: '4-Room', area: 110, rent: 50000, deposit: 100000, mgmt: 5000, maxOcc: 6 },
      ],
    });
  }

  // 14F~15F: 3-Room x 2 + 4-Room x 3 = 5세대/층
  for (let f = 14; f <= 15; f++) {
    specs.push({
      floor: f,
      units: [
        { type: '3-Room', area: 90, rent: 38000, deposit: 76000, mgmt: 4000, maxOcc: 4 },
        { type: '3-Room', area: 90, rent: 38000, deposit: 76000, mgmt: 4000, maxOcc: 4 },
        { type: '4-Room', area: 115, rent: 52000, deposit: 104000, mgmt: 5000, maxOcc: 6 },
        { type: '4-Room', area: 115, rent: 52000, deposit: 104000, mgmt: 5000, maxOcc: 6 },
        { type: '4-Room', area: 115, rent: 52000, deposit: 104000, mgmt: 5000, maxOcc: 6 },
      ],
    });
  }

  // 16F~24F: 4-Room x 2 (테라스 구조)
  for (let f = 16; f <= 24; f++) {
    specs.push({
      floor: f,
      units: [
        { type: '4-Room', area: 130, rent: 65000, deposit: 130000, mgmt: 6000, maxOcc: 6, note: '테라스' },
        { type: '4-Room', area: 130, rent: 65000, deposit: 130000, mgmt: 6000, maxOcc: 6, note: '테라스' },
      ],
    });
  }

  // 25F: 4-Room x 2 (높은 천장)
  specs.push({
    floor: 25,
    units: [
      { type: '4-Room', area: 135, rent: 75000, deposit: 150000, mgmt: 7000, maxOcc: 6, note: '높은 천장' },
      { type: '4-Room', area: 135, rent: 75000, deposit: 150000, mgmt: 7000, maxOcc: 6, note: '높은 천장' },
    ],
  });

  return specs;
}

const floorSpecs = buildFloorSpecs();
const directions = ['East', 'West', 'South', 'North', 'SE', 'NW'];

function generateUnits(): Unit[] {
  const units: Unit[] = [];
  let idx = 0;

  for (const spec of floorSpecs) {
    spec.units.forEach((u, room) => {
      idx++;
      const rand = seededRandom();
      const isOccupied = rand > 0.12;
      const isMaint = !isOccupied && seededRandom() > 0.6;
      units.push({
        id: `u${idx}`,
        building_id: 'b1',
        unit_number: `${spec.floor}${String(room + 1).padStart(2, '0')}`,
        floor: spec.floor,
        unit_type: u.type,
        area_sqm: u.area,
        direction: directions[room % directions.length],
        base_rent: u.rent,
        base_deposit: u.deposit,
        management_fee: u.mgmt,
        furnishing: spec.floor >= 16 ? 'fully' : spec.floor >= 10 ? 'semi' : 'bare',
        floor_note: u.note,
        max_occupants: u.maxOcc,
        status: isMaint ? 'maintenance' : isOccupied ? 'occupied' : 'vacant',
        created_at: '2023-01-01',
        updated_at: '2026-04-01',
      });
    });
  }
  return units;
}

export const units: Unit[] = generateUnits();

// ============================================================
// 임차인
// ============================================================
const koreanNames = [
  { first: '민준', last: '김' }, { first: '서연', last: '이' }, { first: '도윤', last: '박' },
  { first: '하은', last: '최' }, { first: '시우', last: '정' }, { first: '지아', last: '강' },
  { first: '준서', last: '조' }, { first: '서윤', last: '윤' }, { first: '예준', last: '장' },
  { first: '수아', last: '임' }, { first: '지호', last: '한' }, { first: '하윤', last: '오' },
  { first: '현우', last: '신' }, { first: '지유', last: '서' }, { first: '건우', last: '권' },
  { first: '태윤', last: '송' }, { first: '수빈', last: '홍' }, { first: '지원', last: '유' },
  { first: '승현', last: '문' }, { first: '채원', last: '배' },
];

const filipinoNames = [
  { first: 'Maria', last: 'Santos' }, { first: 'Juan', last: 'Dela Cruz' },
  { first: 'Jose', last: 'Reyes' }, { first: 'Ana', last: 'Garcia' },
  { first: 'Pedro', last: 'Lopez' }, { first: 'Rosa', last: 'Martinez' },
  { first: 'Carlos', last: 'Hernandez' }, { first: 'Liza', last: 'Gonzales' },
  { first: 'Marco', last: 'Aquino' }, { first: 'Grace', last: 'Villanueva' },
];

function generateTenants(): Tenant[] {
  const tenants: Tenant[] = [];
  const allNames = [
    ...koreanNames.map(n => ({ ...n, nat: 'Korean' as const })),
    ...filipinoNames.map(n => ({ ...n, nat: 'Filipino' as const })),
  ];
  const occupiedUnits = units.filter(u => u.status === 'occupied');

  occupiedUnits.forEach((unit, i) => {
    const name = allNames[i % allNames.length];
    const maxOcc = unit.max_occupants;
    tenants.push({
      id: `t${i + 1}`,
      first_name: name.first,
      last_name: name.last,
      nationality: name.nat,
      id_type: name.nat === 'Korean' ? 'Passport' : 'UMID',
      id_number: `ID${String(i + 1).padStart(6, '0')}`,
      phone: name.nat === 'Korean' ? `+82-10-${String(1000 + i).slice(-4)}-${String(5000 + i).slice(-4)}` : `+63-9${String(17000000 + i)}`,
      email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@email.com`,
      kakao_id: name.nat === 'Korean' ? `kakao_${name.first.toLowerCase()}` : undefined,
      occupant_count: Math.min(Math.floor(seededRandom() * maxOcc) + 1, maxOcc),
      created_at: '2025-01-15',
    });
  });
  return tenants;
}

export const tenants: Tenant[] = generateTenants();

// ============================================================
// 임대차
// ============================================================
function generateLeases(): Lease[] {
  const leases: Lease[] = [];
  const occupiedUnits = units.filter(u => u.status === 'occupied');

  occupiedUnits.forEach((unit, i) => {
    if (!tenants[i]) return;
    const startMonth = (i % 12) + 1;
    const startDate = `2025-${String(startMonth).padStart(2, '0')}-01`;
    const endMonth = startMonth + (i % 3 === 0 ? 12 : 6);
    const endYear = endMonth > 12 ? 2026 : 2025;
    const endMonthAdj = endMonth > 12 ? endMonth - 12 : endMonth;
    const endDate = `${endYear}-${String(endMonthAdj).padStart(2, '0')}-01`;

    const methods: Lease['payment_method'][] = ['bank_transfer', 'gcash', 'cash', 'stablecoin'];
    leases.push({
      id: `l${i + 1}`,
      unit_id: unit.id,
      tenant_id: tenants[i].id,
      lease_type: i % 3 === 0 ? 'long_term' : 'monthly',
      start_date: startDate,
      end_date: endDate,
      monthly_rent: unit.base_rent,
      deposit_amount: unit.base_deposit,
      management_fee: unit.management_fee,
      payment_day: ((i * 5) % 28) + 1,
      payment_method: methods[i % 4],
      wallet_address: methods[i % 4] === 'stablecoin' ? `0x${String(i).padStart(40, 'a')}` : undefined,
      status: 'active',
      deposit_returned: false,
      created_at: startDate,
      updated_at: startDate,
    });
  });
  return leases;
}

export const leases: Lease[] = generateLeases();

// ============================================================
// 납부 데이터 (최근 3개월)
// ============================================================
function generatePayments(): Payment[] {
  const payments: Payment[] = [];
  let pid = 1;
  const months = ['2026-02', '2026-03', '2026-04'];

  leases.forEach(lease => {
    months.forEach((month, mi) => {
      const dueDay = String(lease.payment_day).padStart(2, '0');
      const dueDate = `${month}-${dueDay}`;
      const rand = seededRandom();
      const isPaid = mi < 2 || rand > 0.3;
      const isOverdue = !isPaid && mi < 2;

      payments.push({
        id: `p${pid++}`,
        lease_id: lease.id,
        payment_type: 'rent',
        due_date: dueDate,
        paid_date: isPaid ? dueDate : undefined,
        amount_due: lease.monthly_rent + lease.management_fee,
        amount_paid: isPaid ? lease.monthly_rent + lease.management_fee : undefined,
        penalty_amount: isOverdue ? lease.monthly_rent * 0.05 : 0,
        status: isPaid ? 'paid' : isOverdue ? 'overdue' : 'pending',
        payment_method: isPaid ? lease.payment_method : undefined,
        reference_no: isPaid ? `REF${String(pid).padStart(6, '0')}` : undefined,
        tx_hash: isPaid && lease.payment_method === 'stablecoin' ? `0xTX${String(pid).padStart(10, '0')}` : undefined,
        created_at: dueDate,
      });
    });
  });
  return payments;
}

export const payments: Payment[] = generatePayments();

// ============================================================
// 안전 점검 시스템 Mock 데이터
// ============================================================

// 유틸리티 체크 (15일마다)
export const utilityChecks: UtilityCheck[] = (() => {
  const checks: UtilityCheck[] = [];
  let cid = 1;
  const occupiedUnits = units.filter(u => u.status === 'occupied');

  // 최근 2회차 데이터
  ['2026-03-15', '2026-04-01'].forEach(date => {
    occupiedUnits.forEach(unit => {
      const elec = Math.round(seededRandom() * 300 + 50);
      const water = Math.round(seededRandom() * 15 + 2);
      // 한 세대는 사용량 0으로 비상 상황
      const isZero = cid === 5 && date === '2026-04-01';
      checks.push({
        id: `uc${cid++}`,
        unit_id: unit.id,
        check_date: date,
        electricity_kwh: isZero ? 0 : elec,
        water_m3: isZero ? 0 : water,
        has_usage: !isZero,
        is_emergency: isZero,
        checked_by: 'Admin',
        created_at: date,
      });
    });
  });
  return checks;
})();

// 월간 방문 점검
export const monthlyVisits: MonthlyVisit[] = (() => {
  const visits: MonthlyVisit[] = [];
  let vid = 1;
  const occupiedUnits = units.filter(u => u.status === 'occupied');

  occupiedUnits.slice(0, 20).forEach((unit, i) => {
    const tenant = tenants[i];
    const occOk = tenant ? tenant.occupant_count <= unit.max_occupants : true;
    visits.push({
      id: `mv${vid++}`,
      unit_id: unit.id,
      lease_id: leases[i]?.id,
      visit_date: '2026-03-20',
      resident_present: seededRandom() > 0.1,
      resident_condition: seededRandom() > 0.9 ? 'concern' : 'good',
      checklist: {
        resident_wellbeing: true,
        unit_clean: seededRandom() > 0.2,
        no_damage: seededRandom() > 0.15,
        smoke_detector_ok: seededRandom() > 0.05,
        occupant_count_ok: occOk,
        actual_occupants: tenant?.occupant_count || 0,
      },
      notes: '',
      inspector: 'Admin',
      created_at: '2026-03-20',
    });
  });
  return visits;
})();

// 시설 점검
export const facilityInspections: FacilityInspection[] = [
  {
    id: 'fi1', unit_id: 'u3', inspection_date: '2026-01-15', inspection_type: 'quarterly',
    items: {
      plumbing_ok: false, plumbing_notes: '세면대 하부 미세 누수 발견',
      electrical_ok: true, walls_ceiling_ok: true, floor_ok: true,
      windows_doors_ok: true, ac_ok: true, water_heater_ok: true,
      fire_safety_ok: true,
    },
    overall_status: 'minor_issues', follow_up_required: true, follow_up_date: '2026-02-01',
    inspector: 'Admin', created_at: '2026-01-15',
  },
  {
    id: 'fi2', unit_id: 'u10', inspection_date: '2026-01-20', inspection_type: 'quarterly',
    items: {
      plumbing_ok: true, electrical_ok: true, walls_ceiling_ok: true, floor_ok: true,
      windows_doors_ok: true, ac_ok: false, ac_notes: '에어컨 필터 교체 필요',
      water_heater_ok: true, fire_safety_ok: true,
    },
    overall_status: 'minor_issues', follow_up_required: true, follow_up_date: '2026-02-10',
    inspector: 'Admin', created_at: '2026-01-20',
  },
];

// ============================================================
// 유지보수 요청
// ============================================================
export const maintenanceRequests: MaintenanceRequest[] = [
  {
    id: 'm1', unit_id: 'u3', lease_id: 'l2', requested_by: 'tenant', request_channel: 'kakao',
    category: 'plumbing', title: '화장실 수도꼭지 누수', description: '세면대 수도꼭지에서 물이 계속 떨어짐',
    priority: 'high', status: 'open', created_at: '2026-04-05', updated_at: '2026-04-05',
  },
  {
    id: 'm2', unit_id: 'u12', lease_id: 'l8', requested_by: 'tenant', request_channel: 'app',
    category: 'ac', title: '에어컨 냉방 불량', description: '에어컨에서 찬바람이 나오지 않음',
    priority: 'normal', status: 'in_progress', assigned_to: 'AC Tech Co.', scheduled_date: '2026-04-10',
    created_at: '2026-04-02', updated_at: '2026-04-06',
  },
  {
    id: 'm3', unit_id: 'u50', requested_by: 'manager', request_channel: 'visit',
    category: 'electrical', title: '복도 조명 교체', description: '18층 복도 LED 조명 3개 교체 필요',
    priority: 'low', status: 'done', completed_date: '2026-04-03', cost: 1500, cost_charged_to: 'owner',
    created_at: '2026-03-28', updated_at: '2026-04-03',
  },
];

// ============================================================
// 헬퍼 함수
// ============================================================
export function getUnitsByFloor(floor: number) {
  return units.filter(u => u.floor === floor);
}

export function getLeaseForUnit(unitId: string) {
  return leases.find(l => l.unit_id === unitId && l.status === 'active');
}

export function getTenantById(tenantId: string) {
  return tenants.find(t => t.id === tenantId);
}

export function getPaymentsForLease(leaseId: string) {
  return payments.filter(p => p.lease_id === leaseId);
}

export function getExpiringLeases(days: number = 30) {
  const today = new Date();
  const limit = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  return leases.filter(l => {
    const end = new Date(l.end_date);
    return l.status === 'active' && end >= today && end <= limit;
  });
}

export function getEmergencyAlerts() {
  return utilityChecks.filter(c => c.is_emergency);
}

export function getOverdueInspections() {
  const today = new Date();
  const occupiedUnits = units.filter(u => u.status === 'occupied');
  const inspectedUnitIds = new Set(monthlyVisits.filter(v => {
    const vDate = new Date(v.visit_date);
    const diff = (today.getTime() - vDate.getTime()) / (1000 * 60 * 60 * 24);
    return diff <= 35; // 35일 이내 점검 기록이 있으면 OK
  }).map(v => v.unit_id));

  return occupiedUnits.filter(u => !inspectedUnitIds.has(u.id));
}

export function getDashboardKPI() {
  const totalUnits = units.length;
  const occupiedUnits = units.filter(u => u.status === 'occupied').length;
  const occupancyRate = Math.round((occupiedUnits / totalUnits) * 100);
  const monthlyRevenue = leases
    .filter(l => l.status === 'active')
    .reduce((sum, l) => sum + l.monthly_rent + l.management_fee, 0);
  const expiringLeases = getExpiringLeases(30).length;
  const emergencyAlerts = getEmergencyAlerts().length;
  const overdueInspections = getOverdueInspections().length;

  return { totalUnits, occupiedUnits, occupancyRate, monthlyRevenue, expiringLeases, emergencyAlerts, overdueInspections };
}

export function getUnitTypeStats() {
  const types = ['3-Room', '4-Room'] as const;
  return types.map(type => ({
    type,
    total: units.filter(u => u.unit_type === type).length,
    occupied: units.filter(u => u.unit_type === type && u.status === 'occupied').length,
  }));
}

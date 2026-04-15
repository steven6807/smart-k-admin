// ARMS 타입 정의 - Aperito Tower 76세대 기준

export interface Building {
  id: string;
  name: string;
  address: string;
  zone: string;
  total_floors: number;
  total_units: number;
  build_year?: number;
  amenities?: Record<string, boolean>;
  manager_id?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Unit {
  id: string;
  building_id: string;
  unit_number: string;
  floor: number;
  unit_type: '3-Room' | '4-Room';
  area_sqm: number;
  direction?: string;
  base_rent: number;
  base_deposit: number;
  management_fee: number; // 관리비
  furnishing: 'bare' | 'semi' | 'fully';
  floor_note?: string; // 테라스, 높은천장 등 특이사항
  max_occupants: number; // 최대 거주 인원
  features?: Record<string, unknown>;
  status: 'vacant' | 'occupied' | 'maintenance';
  photos?: string[];
  created_at: string;
  updated_at: string;
}

export interface Tenant {
  id: string;
  first_name: string;
  last_name: string;
  nationality: 'Korean' | 'Filipino' | 'Other';
  id_type?: 'Passport' | 'UMID' | "Driver's License";
  id_number?: string;
  phone?: string;
  email?: string;
  kakao_id?: string;
  emergency_name?: string;
  emergency_phone?: string;
  occupant_count: number; // 현재 거주 인원
  notes?: string;
  created_at: string;
}

export interface Lease {
  id: string;
  unit_id: string;
  tenant_id: string;
  lease_type: 'monthly' | 'long_term' | 'short_term';
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
  management_fee: number;
  payment_day: number;
  payment_method: 'cash' | 'gcash' | 'bank_transfer' | 'stablecoin';
  wallet_address?: string; // 스테이블코인 결제 주소
  bank_account?: string;
  contract_file?: string;
  signed_at?: string;
  status: 'active' | 'expired' | 'terminated';
  termination_date?: string;
  termination_reason?: string;
  deposit_returned: boolean;
  deposit_return_date?: string;
  deposit_deductions?: Record<string, number>;
  renewal_of?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  lease_id: string;
  payment_type: 'rent' | 'deposit' | 'management' | 'penalty';
  due_date: string;
  paid_date?: string;
  amount_due: number;
  amount_paid?: number;
  penalty_amount: number;
  status: 'pending' | 'paid' | 'overdue' | 'partial';
  payment_method?: 'cash' | 'gcash' | 'bank_transfer' | 'stablecoin';
  reference_no?: string;
  tx_hash?: string; // 스테이블코인 트랜잭션 해시
  receipt_file?: string;
  notes?: string;
  created_at: string;
}

// ============================================================
// 안전 점검 시스템 (Safety Inspection System)
// ============================================================

// 유틸리티 사용량 모니터링 (15일마다)
export interface UtilityCheck {
  id: string;
  unit_id: string;
  check_date: string;
  electricity_kwh: number;
  water_m3: number;
  has_usage: boolean; // 사용량 있음 여부
  is_emergency: boolean; // 비상 상황 (사용량 0)
  notes?: string;
  checked_by: string;
  created_at: string;
}

// 정기 방문 점검 (월 1회)
export interface MonthlyVisit {
  id: string;
  unit_id: string;
  lease_id?: string;
  visit_date: string;
  resident_present: boolean;
  resident_condition: 'good' | 'concern' | 'emergency';
  checklist: {
    resident_wellbeing: boolean;
    unit_clean: boolean;
    no_damage: boolean;
    smoke_detector_ok: boolean;
    occupant_count_ok: boolean;
    actual_occupants: number;
  };
  notes?: string;
  inspector: string;
  digital_signature?: string;
  created_at: string;
}

// 시설 점검 (3~6개월 단위)
export interface FacilityInspection {
  id: string;
  unit_id: string;
  inspection_date: string;
  inspection_type: 'quarterly' | 'semi_annual';
  items: {
    plumbing_ok: boolean;
    plumbing_notes?: string;
    electrical_ok: boolean;
    electrical_notes?: string;
    walls_ceiling_ok: boolean;
    walls_notes?: string;
    floor_ok: boolean;
    floor_notes?: string;
    windows_doors_ok: boolean;
    windows_notes?: string;
    ac_ok: boolean;
    ac_notes?: string;
    water_heater_ok: boolean;
    water_heater_notes?: string;
    fire_safety_ok: boolean;
    fire_safety_notes?: string;
  };
  photos?: string[];
  overall_status: 'pass' | 'minor_issues' | 'major_issues';
  follow_up_required: boolean;
  follow_up_date?: string;
  inspector: string;
  tenant_signature?: string;
  manager_signature?: string;
  notes?: string;
  created_at: string;
}

export interface MaintenanceRequest {
  id: string;
  unit_id: string;
  lease_id?: string;
  requested_by: 'tenant' | 'manager';
  request_channel: 'app' | 'kakao' | 'phone' | 'visit'; // 접수 채널
  category: 'plumbing' | 'electrical' | 'ac' | 'etc';
  title: string;
  description?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'done' | 'closed';
  photos?: string[];
  assigned_to?: string;
  scheduled_date?: string;
  completed_date?: string;
  cost?: number;
  cost_charged_to?: 'tenant' | 'owner';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin' | 'staff';
  language: 'ko' | 'en' | 'fil';
  phone?: string;
  is_active: boolean;
  last_login?: string;
  created_at: string;
}

// 공지사항
export interface Notice {
  id: string;
  title: string;
  content: string;
  category: 'general' | 'maintenance' | 'safety' | 'event' | 'urgent';
  target: 'all' | 'floor' | 'unit';
  target_detail?: string;
  is_pinned: boolean;
  author: string;
  created_at: string;
}

// 주차 관리
export interface ParkingRecord {
  id: string;
  unit_id: string;
  visitor_name: string;
  vehicle_number: string;
  vehicle_type: 'car' | 'motorcycle' | 'van';
  purpose: string;
  registered_by: string;
  entry_time?: string;
  exit_time?: string;
  status: 'registered' | 'entered' | 'exited' | 'expired';
  created_at: string;
}

// 감사 추적 (Audit Trail)
export interface AuditLog {
  id: string;
  action: 'create' | 'update' | 'delete' | 'login' | 'logout' | 'confirm' | 'terminate' | 'renew';
  entity_type: 'unit' | 'lease' | 'payment' | 'maintenance' | 'inspection' | 'notice' | 'parking' | 'auth';
  entity_id: string;
  description: string;
  user_name: string;
  user_role: string;
  created_at: string;
}

// 대시보드 KPI
export interface DashboardKPI {
  totalUnits: number;
  occupiedUnits: number;
  occupancyRate: number;
  monthlyRevenue: number;
  expiringLeases: number;
  overdueInspections: number;
  emergencyAlerts: number;
}

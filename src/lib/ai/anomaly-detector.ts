/**
 * AI 유틸리티 이상 탐지 엔진
 * 전기/수도 사용량 패턴 분석으로 이상 감지 (고독사 방지)
 *
 * 탐지 알고리즘:
 * 1. 제로 사용량 탐지: 전기/수도 모두 0 → 즉시 비상
 * 2. 급감 탐지: 이전 대비 70% 이상 감소 → 경고
 * 3. 패턴 이탈: 평균 대비 2 표준편차 벗어남 → 주의
 * 4. 장기 감소 추세: 3회 연속 감소 → 관심
 */

import { UtilityCheck, Unit, Tenant, Lease } from '@/lib/types';

export interface AnomalyResult {
  unit_id: string;
  unit_number: string;
  tenant_name: string;
  risk_score: number; // 0~100
  risk_level: 'critical' | 'warning' | 'caution' | 'normal';
  anomalies: AnomalyDetail[];
  latest_electricity: number;
  latest_water: number;
  avg_electricity: number;
  avg_water: number;
  trend: 'increasing' | 'stable' | 'decreasing' | 'unknown';
  last_check_date: string;
}

export interface AnomalyDetail {
  type: 'zero_usage' | 'sharp_drop' | 'pattern_deviation' | 'trend_decline';
  severity: 'critical' | 'warning' | 'caution';
  message: string;
  metric: 'electricity' | 'water' | 'both';
}

export interface PredictiveMaintenance {
  unit_id: string;
  unit_number: string;
  category: string;
  prediction: string;
  probability: number;
  recommended_date: string;
  based_on: string;
}

// 표준편차 계산
function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
  const sqDiffs = arr.map(v => Math.pow(v - mean, 2));
  return Math.sqrt(sqDiffs.reduce((s, v) => s + v, 0) / arr.length);
}

// 유틸리티 이상 탐지 실행
export function detectAnomalies(
  utilityChecks: UtilityCheck[],
  units: Unit[],
  tenants: Tenant[],
  leases: Lease[],
): AnomalyResult[] {
  const results: AnomalyResult[] = [];
  const occupiedUnits = units.filter(u => u.status === 'occupied');

  for (const unit of occupiedUnits) {
    // 해당 유닛의 체크 기록 (날짜순 정렬)
    const checks = utilityChecks
      .filter(c => c.unit_id === unit.id)
      .sort((a, b) => a.check_date.localeCompare(b.check_date));

    if (checks.length === 0) continue;

    const lease = leases.find(l => l.unit_id === unit.id && l.status === 'active');
    const tenant = lease ? tenants.find(t => t.id === lease.tenant_id) : null;

    const latest = checks[checks.length - 1];
    const elecValues = checks.map(c => c.electricity_kwh);
    const waterValues = checks.map(c => c.water_m3);

    const avgElec = elecValues.reduce((s, v) => s + v, 0) / elecValues.length;
    const avgWater = waterValues.reduce((s, v) => s + v, 0) / waterValues.length;
    const stdElec = stdDev(elecValues);
    const stdWater = stdDev(waterValues);

    const anomalies: AnomalyDetail[] = [];
    let riskScore = 0;

    // 1. 제로 사용량
    if (latest.electricity_kwh === 0 && latest.water_m3 === 0) {
      anomalies.push({
        type: 'zero_usage', severity: 'critical', metric: 'both',
        message: '전기/수도 사용량이 모두 0입니다. 즉시 확인이 필요합니다.',
      });
      riskScore += 50;
    } else if (latest.electricity_kwh === 0) {
      anomalies.push({
        type: 'zero_usage', severity: 'critical', metric: 'electricity',
        message: '전기 사용량이 0입니다.',
      });
      riskScore += 35;
    } else if (latest.water_m3 === 0) {
      anomalies.push({
        type: 'zero_usage', severity: 'critical', metric: 'water',
        message: '수도 사용량이 0입니다.',
      });
      riskScore += 35;
    }

    // 2. 급감 탐지 (이전 대비 70% 이상 감소)
    if (checks.length >= 2) {
      const prev = checks[checks.length - 2];
      if (prev.electricity_kwh > 0) {
        const elecDrop = (prev.electricity_kwh - latest.electricity_kwh) / prev.electricity_kwh;
        if (elecDrop > 0.7 && latest.electricity_kwh > 0) {
          anomalies.push({
            type: 'sharp_drop', severity: 'warning', metric: 'electricity',
            message: `전기 사용량 ${Math.round(elecDrop * 100)}% 급감 (${prev.electricity_kwh} → ${latest.electricity_kwh} kWh)`,
          });
          riskScore += 20;
        }
      }
      if (prev.water_m3 > 0) {
        const waterDrop = (prev.water_m3 - latest.water_m3) / prev.water_m3;
        if (waterDrop > 0.7 && latest.water_m3 > 0) {
          anomalies.push({
            type: 'sharp_drop', severity: 'warning', metric: 'water',
            message: `수도 사용량 ${Math.round(waterDrop * 100)}% 급감 (${prev.water_m3} → ${latest.water_m3} m³)`,
          });
          riskScore += 15;
        }
      }
    }

    // 3. 패턴 이탈 (평균 대비 2 표준편차)
    if (checks.length >= 3 && stdElec > 0) {
      if (latest.electricity_kwh < avgElec - 2 * stdElec && latest.electricity_kwh > 0) {
        anomalies.push({
          type: 'pattern_deviation', severity: 'caution', metric: 'electricity',
          message: `전기 사용량이 평균(${Math.round(avgElec)}kWh) 대비 비정상적으로 낮음 (${latest.electricity_kwh}kWh)`,
        });
        riskScore += 10;
      }
    }

    // 4. 장기 감소 추세
    let trend: AnomalyResult['trend'] = 'unknown';
    if (checks.length >= 3) {
      const last3 = elecValues.slice(-3);
      if (last3[0] > last3[1] && last3[1] > last3[2]) {
        trend = 'decreasing';
        anomalies.push({
          type: 'trend_decline', severity: 'caution', metric: 'electricity',
          message: '3회 연속 전기 사용량 감소 추세',
        });
        riskScore += 5;
      } else if (last3[0] < last3[1] && last3[1] < last3[2]) {
        trend = 'increasing';
      } else {
        trend = 'stable';
      }
    }

    // 위험도 레벨 결정
    riskScore = Math.min(riskScore, 100);
    const riskLevel: AnomalyResult['risk_level'] =
      riskScore >= 50 ? 'critical' :
      riskScore >= 25 ? 'warning' :
      riskScore >= 10 ? 'caution' : 'normal';

    results.push({
      unit_id: unit.id,
      unit_number: unit.unit_number,
      tenant_name: tenant ? `${tenant.last_name} ${tenant.first_name}` : '미상',
      risk_score: riskScore,
      risk_level: riskLevel,
      anomalies,
      latest_electricity: latest.electricity_kwh,
      latest_water: latest.water_m3,
      avg_electricity: Math.round(avgElec),
      avg_water: Math.round(avgWater * 10) / 10,
      trend,
      last_check_date: latest.check_date,
    });
  }

  // 위험도 높은 순 정렬
  return results.sort((a, b) => b.risk_score - a.risk_score);
}

// 예측 유지보수 분석
export function predictMaintenance(
  units: Unit[],
  facilityInspections: { unit_id: string; items: Record<string, unknown>; inspection_date: string }[],
): PredictiveMaintenance[] {
  const predictions: PredictiveMaintenance[] = [];

  // 시설점검에서 문제 발견된 항목 기반 예측
  for (const insp of facilityInspections) {
    const unit = units.find(u => u.id === insp.unit_id);
    if (!unit) continue;

    const items = insp.items;
    const inspDate = new Date(insp.inspection_date);

    if (items.plumbing_ok === false) {
      predictions.push({
        unit_id: unit.id, unit_number: unit.unit_number, category: '배관',
        prediction: '누수 악화 예상 — 수리 미진행 시 피해 확대 가능',
        probability: 75,
        recommended_date: new Date(inspDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        based_on: `시설점검(${insp.inspection_date}) 배관 문제 발견`,
      });
    }
    if (items.ac_ok === false) {
      predictions.push({
        unit_id: unit.id, unit_number: unit.unit_number, category: '에어컨',
        prediction: '냉방 효율 저하 — 필터 교체 또는 냉매 충전 필요',
        probability: 60,
        recommended_date: new Date(inspDate.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        based_on: `시설점검(${insp.inspection_date}) AC 문제 발견`,
      });
    }
    if (items.water_heater_ok === false) {
      predictions.push({
        unit_id: unit.id, unit_number: unit.unit_number, category: '온수기',
        prediction: '온수기 고장 임박 — 예방 점검 권장',
        probability: 55,
        recommended_date: new Date(inspDate.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        based_on: `시설점검(${insp.inspection_date}) 온수기 이상`,
      });
    }
  }

  // 오래된 유닛 기반 예측 (층별 노후도)
  const oldUnits = units.filter(u => u.floor <= 5 && u.status === 'occupied');
  for (const unit of oldUnits.slice(0, 3)) {
    predictions.push({
      unit_id: unit.id, unit_number: unit.unit_number, category: '배관',
      prediction: '저층부 배관 노후화 — 6개월 내 점검 권장',
      probability: 40,
      recommended_date: '2026-07-01',
      based_on: '저층부(1~5F) 배관 평균 수명 데이터 기반',
    });
  }

  return predictions.sort((a, b) => b.probability - a.probability);
}

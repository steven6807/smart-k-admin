'use client';

import { useMemo, useState } from 'react';
import { Brain, AlertTriangle, TrendingDown, Activity, Wrench, Shield, Zap, Droplets } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { detectAnomalies, predictMaintenance, AnomalyResult, PredictiveMaintenance } from '@/lib/ai/anomaly-detector';
import { cn, formatDate } from '@/lib/utils';

const riskColors = {
  critical: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-700', badge: 'bg-red-100 text-red-800', label: '위험' },
  warning: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-700', badge: 'bg-orange-100 text-orange-800', label: '경고' },
  caution: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-700', badge: 'bg-yellow-100 text-yellow-800', label: '주의' },
  normal: { bg: 'bg-green-50', border: 'border-green-300', text: 'text-green-700', badge: 'bg-green-100 text-green-800', label: '정상' },
};

export default function AIPage() {
  const units = useAppStore(s => s.units);
  const tenants = useAppStore(s => s.tenants);
  const leases = useAppStore(s => s.leases);
  const utilityChecks = useAppStore(s => s.utilityChecks);
  const facilityInspections = useAppStore(s => s.facilityInspections);

  const [tab, setTab] = useState<'anomaly' | 'maintenance'>('anomaly');

  const anomalies = useMemo(() =>
    detectAnomalies(utilityChecks, units, tenants, leases),
    [utilityChecks, units, tenants, leases]
  );

  const predictions = useMemo(() =>
    predictMaintenance(units, facilityInspections),
    [units, facilityInspections]
  );

  const critical = anomalies.filter(a => a.risk_level === 'critical').length;
  const warning = anomalies.filter(a => a.risk_level === 'warning').length;
  const caution = anomalies.filter(a => a.risk_level === 'caution').length;
  const normal = anomalies.filter(a => a.risk_level === 'normal').length;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Brain className="w-6 h-6 text-purple-600" />
          <h1 className="text-2xl font-bold text-foreground">AI 분석</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-1">유틸리티 이상 탐지 및 예측 유지보수</p>
      </div>

      {/* Critical Alert */}
      {critical > 0 && (
        <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-red-800">즉시 조치 필요: {critical}건의 위험 감지</h3>
            <p className="text-xs text-red-700 mt-1">전기/수도 사용량 패턴에서 비상 상황이 감지되었습니다. 고독사 방지를 위해 즉시 방문 확인하세요.</p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard icon={<AlertTriangle className="w-5 h-5" />} label="위험" count={critical} color="red" />
        <SummaryCard icon={<TrendingDown className="w-5 h-5" />} label="경고" count={warning} color="orange" />
        <SummaryCard icon={<Activity className="w-5 h-5" />} label="주의" count={caution} color="yellow" />
        <SummaryCard icon={<Shield className="w-5 h-5" />} label="정상" count={normal} color="green" />
      </div>

      {/* Tab */}
      <div className="flex gap-1 bg-muted p-1 rounded-lg">
        <button onClick={() => setTab('anomaly')}
          className={cn('flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors flex-1 justify-center',
            tab === 'anomaly' ? 'bg-white text-foreground font-medium shadow-sm' : 'text-muted-foreground')}>
          <Zap className="w-4 h-4" />유틸리티 이상 탐지 ({anomalies.filter(a => a.risk_level !== 'normal').length}건)
        </button>
        <button onClick={() => setTab('maintenance')}
          className={cn('flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors flex-1 justify-center',
            tab === 'maintenance' ? 'bg-white text-foreground font-medium shadow-sm' : 'text-muted-foreground')}>
          <Wrench className="w-4 h-4" />예측 유지보수 ({predictions.length}건)
        </button>
      </div>

      {/* Content */}
      {tab === 'anomaly' ? (
        <AnomalyList anomalies={anomalies} />
      ) : (
        <MaintenanceList predictions={predictions} />
      )}
    </div>
  );
}

function SummaryCard({ icon, label, count, color }: { icon: React.ReactNode; label: string; count: number; color: string }) {
  const colors: Record<string, string> = {
    red: 'bg-red-50 text-red-600', orange: 'bg-orange-50 text-orange-600',
    yellow: 'bg-yellow-50 text-yellow-600', green: 'bg-green-50 text-green-600',
  };
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center mb-2', colors[color])}>{icon}</div>
      <p className="text-2xl font-bold">{count}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function AnomalyList({ anomalies }: { anomalies: AnomalyResult[] }) {
  return (
    <div className="space-y-3">
      {anomalies.length === 0 && <p className="text-center text-muted-foreground py-8">분석할 데이터가 없습니다.</p>}
      {anomalies.map(a => {
        const rc = riskColors[a.risk_level];
        return (
          <div key={a.unit_id} className={cn('rounded-xl border-2 p-4', rc.bg, rc.border)}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold">Unit {a.unit_number}</span>
                  <span className="text-xs text-muted-foreground">{a.tenant_name}</span>
                  <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold', rc.badge)}>{rc.label}</span>
                </div>

                {/* Risk Score Bar */}
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-muted-foreground w-16">위험도</span>
                  <div className="flex-1 bg-white/80 rounded-full h-3 overflow-hidden">
                    <div className={cn('h-full rounded-full transition-all',
                      a.risk_score >= 50 ? 'bg-red-500' : a.risk_score >= 25 ? 'bg-orange-500' : a.risk_score >= 10 ? 'bg-yellow-500' : 'bg-green-500'
                    )} style={{ width: `${a.risk_score}%` }} />
                  </div>
                  <span className="text-xs font-bold w-8">{a.risk_score}</span>
                </div>

                {/* Usage Stats */}
                <div className="flex gap-4 text-xs mb-2">
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-yellow-500" />
                    전기: <b>{a.latest_electricity}</b> kWh (평균 {a.avg_electricity})
                  </span>
                  <span className="flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-blue-500" />
                    수도: <b>{a.latest_water}</b> m³ (평균 {a.avg_water})
                  </span>
                  <span>추세: {a.trend === 'decreasing' ? '📉 감소' : a.trend === 'increasing' ? '📈 증가' : a.trend === 'stable' ? '➡️ 안정' : '❓'}</span>
                </div>

                {/* Anomaly Details */}
                {a.anomalies.length > 0 && (
                  <div className="space-y-1">
                    {a.anomalies.map((d, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <span>{d.severity === 'critical' ? '🔴' : d.severity === 'warning' ? '🟠' : '🟡'}</span>
                        <span className={rc.text}>{d.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs text-muted-foreground">마지막 점검</p>
                <p className="text-xs font-medium">{a.last_check_date}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MaintenanceList({ predictions }: { predictions: PredictiveMaintenance[] }) {
  return (
    <div className="space-y-3">
      {predictions.length === 0 && <p className="text-center text-muted-foreground py-8">예측 데이터가 없습니다.</p>}
      {predictions.map((p, i) => (
        <div key={i} className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-bold">Unit {p.unit_number}</span>
                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-[10px] font-medium">{p.category}</span>
              </div>
              <p className="text-sm text-foreground">{p.prediction}</p>
              <p className="text-xs text-muted-foreground mt-1">근거: {p.based_on}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="flex items-center gap-1">
                <div className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold"
                  style={{
                    borderColor: p.probability >= 70 ? '#ef4444' : p.probability >= 50 ? '#f59e0b' : '#22c55e',
                    color: p.probability >= 70 ? '#ef4444' : p.probability >= 50 ? '#f59e0b' : '#22c55e',
                  }}>
                  {p.probability}%
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">권장일: {p.recommended_date}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

'use client';

import { Building2, MapPin, Layers, DoorOpen, Calendar } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { cn } from '@/lib/utils';

export default function BuildingsPage() {
  const buildings = useAppStore(s => s.buildings);
  const units = useAppStore(s => s.units);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">건물 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">등록된 건물 목록 및 상세 정보</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {buildings.map(building => {
          const buildingUnits = units.filter(u => u.building_id === building.id);
          const occupied = buildingUnits.filter(u => u.status === 'occupied').length;
          const vacant = buildingUnits.filter(u => u.status === 'vacant').length;
          const maintenance = buildingUnits.filter(u => u.status === 'maintenance').length;
          const rate = Math.round((occupied / buildingUnits.length) * 100);

          return (
            <div key={building.id} className="bg-white rounded-xl border border-border overflow-hidden">
              {/* Header */}
              <div className="bg-primary/5 px-6 py-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold">{building.name}</h2>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        {building.zone}
                      </div>
                    </div>
                  </div>
                  <span className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium',
                    building.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                  )}>
                    {building.status === 'active' ? '운영중' : '비활성'}
                  </span>
                </div>
              </div>

              {/* Stats */}
              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  <StatItem icon={<Layers className="w-4 h-4" />} label="총 층수" value={`${building.total_floors}층`} />
                  <StatItem icon={<DoorOpen className="w-4 h-4" />} label="총 호실" value={`${building.total_units}실`} />
                  <StatItem icon={<Calendar className="w-4 h-4" />} label="준공년도" value={`${building.build_year}년`} />
                  <StatItem icon={<Building2 className="w-4 h-4" />} label="입주율" value={`${rate}%`} />
                </div>

                {/* Unit Status Summary */}
                <div className="flex flex-wrap gap-3 mb-4">
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="w-3 h-3 rounded-full bg-green-500" /> 입주 {occupied}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="w-3 h-3 rounded-full bg-red-500" /> 공실 {vacant}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="w-3 h-3 rounded-full bg-gray-400" /> 유지보수 {maintenance}
                  </span>
                </div>

                {/* Amenities */}
                {building.amenities && (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(building.amenities).filter(([, v]) => v).map(([key]) => (
                      <span key={key} className="px-2 py-1 bg-muted rounded text-xs text-muted-foreground capitalize">
                        {key}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-muted-foreground">{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

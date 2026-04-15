'use client';

import { useState, useMemo } from 'react';
import { DoorOpen, Search, Save } from 'lucide-react';
import { useAppStore, getLeaseForUnit, getTenantById } from '@/lib/api/store';
import { formatPHP, cn, getStatusBadgeClass } from '@/lib/utils';
import { TOTAL_FLOORS } from '@/lib/mock-data';
import { Unit } from '@/lib/types';
import Dialog from '@/components/ui/dialog';

export default function UnitsPage() {
  const units = useAppStore(s => s.units);
  const leases = useAppStore(s => s.leases);
  const tenants = useAppStore(s => s.tenants);
  const updateUnit = useAppStore(s => s.updateUnit);

  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Partial<Unit>>({});

  const allFloors = useMemo(() => Array.from({ length: TOTAL_FLOORS }, (_, i) => i + 1).filter(f => f !== 2), []);

  const filteredUnits = units.filter(u => {
    if (selectedFloor && u.floor !== selectedFloor) return false;
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (search && !u.unit_number.includes(search)) return false;
    return true;
  });

  const statusLabels: Record<string, string> = { occupied: '입주', vacant: '공실', maintenance: '유지보수' };
  const displayFloors = selectedFloor ? [selectedFloor] : allFloors;

  function openDetail(unit: Unit) {
    setSelectedUnit(unit);
    setEditMode(false);
    setEditData({});
  }

  function startEdit() {
    if (!selectedUnit) return;
    setEditMode(true);
    setEditData({ base_rent: selectedUnit.base_rent, management_fee: selectedUnit.management_fee, status: selectedUnit.status });
  }

  function saveEdit() {
    if (!selectedUnit) return;
    updateUnit(selectedUnit.id, editData);
    setSelectedUnit({ ...selectedUnit, ...editData } as Unit);
    setEditMode(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">호실 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">Aperito Tower 전체 {units.length}세대 현황 (25층)</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" placeholder="호실 검색..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <select value={selectedFloor ?? ''} onChange={e => setSelectedFloor(e.target.value ? Number(e.target.value) : null)}
          className="px-3 py-2 text-sm border border-border rounded-lg bg-white cursor-pointer">
          <option value="">전체 층</option>
          {allFloors.map(f => <option key={f} value={f}>{f}층</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-lg bg-white cursor-pointer">
          <option value="all">전체 상태</option>
          <option value="occupied">입주</option>
          <option value="vacant">공실</option>
          <option value="maintenance">유지보수</option>
        </select>
      </div>

      {/* Unit Grid */}
      <div className="space-y-4">
        {displayFloors.slice().reverse().map(floor => {
          const floorUnits = filteredUnits.filter(u => u.floor === floor);
          if (floorUnits.length === 0) return null;
          return (
            <div key={floor} className="flex items-center gap-3">
              <div className="w-12 text-right flex-shrink-0">
                <span className="text-sm font-semibold text-muted-foreground">{floor}F</span>
              </div>
              <div className="flex gap-2 flex-1">
                {floorUnits.map(unit => {
                  const lease = getLeaseForUnit(leases, unit.id);
                  const tenant = lease ? getTenantById(tenants, lease.tenant_id) : null;
                  return (
                    <div key={unit.id} onClick={() => openDetail(unit)}
                      className={cn(
                        'flex-1 max-w-[200px] bg-white rounded-lg border-2 p-2.5 cursor-pointer hover:shadow-md transition-all',
                        unit.status === 'occupied' ? 'border-green-300 bg-green-50/50' :
                        unit.status === 'vacant' ? 'border-red-300 bg-red-50/50' : 'border-gray-300 bg-gray-50/50'
                      )}>
                      <div className="text-center">
                        <DoorOpen className={cn('w-5 h-5 mx-auto mb-0.5',
                          unit.status === 'occupied' ? 'text-green-600' : unit.status === 'vacant' ? 'text-red-500' : 'text-gray-400')} />
                        <p className="text-sm font-bold">{unit.unit_number}</p>
                        <p className="text-[10px] text-muted-foreground">{unit.unit_type} · {unit.area_sqm}m²{unit.floor_note ? ` · ${unit.floor_note}` : ''}</p>
                        <span className={cn('inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium', getStatusBadgeClass(unit.status))}>
                          {statusLabels[unit.status]}
                        </span>
                        {tenant && <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{tenant.last_name}{tenant.first_name}</p>}
                        <p className="text-[10px] font-medium text-primary mt-0.5">{formatPHP(unit.base_rent)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="flex flex-wrap gap-4 p-4 bg-white rounded-xl border border-border">
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500" /><span className="text-sm">입주: {filteredUnits.filter(u => u.status === 'occupied').length}</span></div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /><span className="text-sm">공실: {filteredUnits.filter(u => u.status === 'vacant').length}</span></div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-gray-400" /><span className="text-sm">유지보수: {filteredUnits.filter(u => u.status === 'maintenance').length}</span></div>
        <div className="ml-auto text-sm text-muted-foreground">총 {filteredUnits.length}세대</div>
      </div>

      {/* Unit Detail Dialog */}
      {selectedUnit && (
        <Dialog open={!!selectedUnit} onClose={() => setSelectedUnit(null)} title={`Unit ${selectedUnit.unit_number} 상세`}
          description={`${selectedUnit.unit_type} · ${selectedUnit.area_sqm}m² · ${selectedUnit.floor}F${selectedUnit.floor_note ? ` · ${selectedUnit.floor_note}` : ''}`} size="md">
          {(() => {
            const lease = getLeaseForUnit(leases, selectedUnit.id);
            const tenant = lease ? getTenantById(tenants, lease.tenant_id) : null;
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">상태</p>
                    {editMode ? (
                      <select value={editData.status || selectedUnit.status} onChange={e => setEditData(d => ({ ...d, status: e.target.value as Unit['status'] }))}
                        className="mt-1 w-full px-2 py-1.5 border border-border rounded text-sm bg-white">
                        <option value="vacant">공실</option><option value="occupied">입주</option><option value="maintenance">유지보수</option>
                      </select>
                    ) : (
                      <span className={cn('inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium', getStatusBadgeClass(selectedUnit.status))}>{statusLabels[selectedUnit.status]}</span>
                    )}
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">방향</p>
                    <p className="text-sm font-medium mt-1">{selectedUnit.direction || '-'}</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">월세 (PHP)</p>
                    {editMode ? (
                      <input type="number" value={editData.base_rent ?? selectedUnit.base_rent} onChange={e => setEditData(d => ({ ...d, base_rent: Number(e.target.value) }))}
                        className="mt-1 w-full px-2 py-1.5 border border-border rounded text-sm" />
                    ) : <p className="text-sm font-medium mt-1">{formatPHP(selectedUnit.base_rent)}</p>}
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">관리비 (PHP)</p>
                    {editMode ? (
                      <input type="number" value={editData.management_fee ?? selectedUnit.management_fee} onChange={e => setEditData(d => ({ ...d, management_fee: Number(e.target.value) }))}
                        className="mt-1 w-full px-2 py-1.5 border border-border rounded text-sm" />
                    ) : <p className="text-sm font-medium mt-1">{formatPHP(selectedUnit.management_fee)}</p>}
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">최대 인원</p>
                    <p className="text-sm font-medium mt-1">{selectedUnit.max_occupants}명</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">가구</p>
                    <p className="text-sm font-medium mt-1 capitalize">{selectedUnit.furnishing}</p>
                  </div>
                </div>

                {tenant && lease && (
                  <div className="border border-border rounded-lg p-4">
                    <h4 className="text-sm font-semibold mb-2">현재 임차인</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-muted-foreground">이름: </span><span className="font-medium">{tenant.last_name} {tenant.first_name}</span></div>
                      <div><span className="text-muted-foreground">국적: </span>{tenant.nationality}</div>
                      <div><span className="text-muted-foreground">전화: </span>{tenant.phone || '-'}</div>
                      <div><span className="text-muted-foreground">카카오: </span>{tenant.kakao_id || '-'}</div>
                      <div><span className="text-muted-foreground">거주인원: </span>{tenant.occupant_count}명 / {selectedUnit.max_occupants}명</div>
                      <div><span className="text-muted-foreground">계약만료: </span>{lease.end_date}</div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                  {editMode ? (
                    <>
                      <button onClick={() => setEditMode(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">취소</button>
                      <button onClick={saveEdit} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
                        <Save className="w-4 h-4" />저장
                      </button>
                    </>
                  ) : (
                    <button onClick={startEdit} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">편집</button>
                  )}
                </div>
              </div>
            );
          })()}
        </Dialog>
      )}
    </div>
  );
}

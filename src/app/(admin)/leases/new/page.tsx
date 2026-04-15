'use client';

import { useState } from 'react';
import { ArrowLeft, Save, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/api/store';
import { formatPHP } from '@/lib/utils';
import { Lease, Tenant } from '@/lib/types';

export default function NewLeasePage() {
  const router = useRouter();
  const units = useAppStore(s => s.units);
  const tenants = useAppStore(s => s.tenants);
  const addLease = useAppStore(s => s.addLease);
  const addTenant = useAppStore(s => s.addTenant);

  const vacantUnits = units.filter(u => u.status === 'vacant');
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    unit_id: '',
    tenant_type: 'existing' as 'existing' | 'new',
    tenant_id: '',
    new_first: '', new_last: '', new_nationality: 'Korean' as Tenant['nationality'], new_phone: '', new_email: '',
    lease_type: 'monthly',
    start_date: '',
    end_date: '',
    monthly_rent: 0,
    deposit_amount: 0,
    management_fee: 4000,
    payment_day: 1,
    payment_method: 'gcash' as Lease['payment_method'],
    wallet_address: '',
    notes: '',
  });

  const selectedUnit = units.find(u => u.id === form.unit_id);

  function handleUnitChange(unitId: string) {
    const unit = units.find(u => u.id === unitId);
    setForm(prev => ({
      ...prev, unit_id: unitId,
      monthly_rent: unit?.base_rent || 0,
      deposit_amount: unit?.base_deposit || 0,
      management_fee: unit?.management_fee || 4000,
    }));
  }

  function handleSave() {
    if (!form.unit_id || !form.start_date || !form.end_date) return;

    let tenantId = form.tenant_id;

    // 신규 임차인 등록
    if (form.tenant_type === 'new' && form.new_first && form.new_last) {
      tenantId = `t_new_${Date.now()}`;
      addTenant({
        id: tenantId,
        first_name: form.new_first,
        last_name: form.new_last,
        nationality: form.new_nationality,
        phone: form.new_phone,
        email: form.new_email,
        occupant_count: 1,
        created_at: new Date().toISOString().split('T')[0],
      });
    }

    if (!tenantId) return;

    const lease: Lease = {
      id: `l_new_${Date.now()}`,
      unit_id: form.unit_id,
      tenant_id: tenantId,
      lease_type: form.lease_type as Lease['lease_type'],
      start_date: form.start_date,
      end_date: form.end_date,
      monthly_rent: form.monthly_rent,
      deposit_amount: form.deposit_amount,
      management_fee: form.management_fee,
      payment_day: form.payment_day,
      payment_method: form.payment_method,
      wallet_address: form.payment_method === 'stablecoin' ? form.wallet_address : undefined,
      status: 'active',
      deposit_returned: false,
      created_at: new Date().toISOString().split('T')[0],
      updated_at: new Date().toISOString().split('T')[0],
    };

    addLease(lease);
    setSaved(true);
    setTimeout(() => router.push('/leases'), 1500);
  }

  if (saved) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
        <h2 className="text-xl font-bold">계약이 등록되었습니다!</h2>
        <p className="text-sm text-muted-foreground mt-2">목록으로 이동합니다...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/leases" className="p-2 hover:bg-muted rounded-lg"><ArrowLeft className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">신규 계약 등록</h1>
          <p className="text-sm text-muted-foreground mt-1">새로운 임대차 계약을 등록합니다</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border p-6 space-y-6">
        {/* 1. 호실 선택 */}
        <div>
          <label className="block text-sm font-medium mb-2">1. 호실 선택 *</label>
          <select value={form.unit_id} onChange={e => handleUnitChange(e.target.value)}
            className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
            <option value="">호실을 선택하세요 ({vacantUnits.length}개 공실)</option>
            {vacantUnits.map(u => (
              <option key={u.id} value={u.id}>{u.unit_number} ({u.unit_type}, {u.area_sqm}m², {formatPHP(u.base_rent)}/월)</option>
            ))}
          </select>
        </div>

        {/* 2. 임차인 */}
        <div>
          <label className="block text-sm font-medium mb-2">2. 임차인 *</label>
          <div className="flex gap-2 mb-2">
            <button onClick={() => setForm(p => ({ ...p, tenant_type: 'existing' }))}
              className={`px-3 py-1.5 text-xs rounded-lg ${form.tenant_type === 'existing' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
              기존 임차인
            </button>
            <button onClick={() => setForm(p => ({ ...p, tenant_type: 'new' }))}
              className={`px-3 py-1.5 text-xs rounded-lg ${form.tenant_type === 'new' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
              신규 등록
            </button>
          </div>
          {form.tenant_type === 'existing' ? (
            <select value={form.tenant_id} onChange={e => setForm(p => ({ ...p, tenant_id: e.target.value }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
              <option value="">임차인을 선택하세요</option>
              {tenants.map(t => <option key={t.id} value={t.id}>{t.last_name} {t.first_name} ({t.nationality}) - {t.phone}</option>)}
            </select>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="성 *" value={form.new_last} onChange={e => setForm(p => ({ ...p, new_last: e.target.value }))}
                className="px-3 py-2.5 border border-border rounded-lg text-sm" />
              <input placeholder="이름 *" value={form.new_first} onChange={e => setForm(p => ({ ...p, new_first: e.target.value }))}
                className="px-3 py-2.5 border border-border rounded-lg text-sm" />
              <select value={form.new_nationality} onChange={e => setForm(p => ({ ...p, new_nationality: e.target.value as Tenant['nationality'] }))}
                className="px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
                <option value="Korean">Korean</option><option value="Filipino">Filipino</option><option value="Other">Other</option>
              </select>
              <input placeholder="전화번호" value={form.new_phone} onChange={e => setForm(p => ({ ...p, new_phone: e.target.value }))}
                className="px-3 py-2.5 border border-border rounded-lg text-sm" />
            </div>
          )}
        </div>

        {/* 3~9: 기존 폼 필드 (간략화) */}
        <div>
          <label className="block text-sm font-medium mb-2">3. 계약 유형</label>
          <select value={form.lease_type} onChange={e => setForm(p => ({ ...p, lease_type: e.target.value }))}
            className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
            <option value="monthly">월세</option><option value="long_term">장기</option><option value="short_term">단기</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">4. 시작일 *</label>
            <input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">종료일 *</label>
            <input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">5. 월세 (PHP)</label>
            <input type="number" value={form.monthly_rent} onChange={e => setForm(p => ({ ...p, monthly_rent: Number(e.target.value) }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">6. 보증금 (PHP)</label>
            <input type="number" value={form.deposit_amount} onChange={e => setForm(p => ({ ...p, deposit_amount: Number(e.target.value) }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">관리비 (PHP)</label>
            <input type="number" value={form.management_fee} onChange={e => setForm(p => ({ ...p, management_fee: Number(e.target.value) }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">7. 납부일 (매월)</label>
            <input type="number" min={1} max={28} value={form.payment_day} onChange={e => setForm(p => ({ ...p, payment_day: Number(e.target.value) }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">8. 납부 방법</label>
            <select value={form.payment_method} onChange={e => setForm(p => ({ ...p, payment_method: e.target.value as Lease['payment_method'] }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
              <option value="gcash">GCash</option><option value="bank_transfer">은행 이체</option><option value="cash">현금</option><option value="stablecoin">스테이블코인</option>
            </select>
          </div>
        </div>

        {form.payment_method === 'stablecoin' && (
          <div>
            <label className="block text-sm font-medium mb-2">지갑 주소</label>
            <input type="text" value={form.wallet_address} onChange={e => setForm(p => ({ ...p, wallet_address: e.target.value }))}
              placeholder="0x..." className="w-full px-3 py-2.5 border border-border rounded-lg text-sm font-mono" />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">9. 비고</label>
          <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={3}
            className="w-full px-3 py-2.5 border border-border rounded-lg text-sm resize-none" placeholder="특이사항을 입력하세요..." />
        </div>

        {/* Summary */}
        {selectedUnit && (
          <div className="bg-muted/50 rounded-lg p-4 space-y-1">
            <h4 className="text-sm font-semibold mb-2">계약 요약</h4>
            <p className="text-sm">호실: <span className="font-medium">{selectedUnit.unit_number}</span> ({selectedUnit.unit_type})</p>
            <p className="text-sm">월세: <span className="font-medium">{formatPHP(form.monthly_rent)}</span></p>
            <p className="text-sm">보증금: <span className="font-medium">{formatPHP(form.deposit_amount)}</span></p>
            <p className="text-sm">총 월 납부액: <span className="font-medium">{formatPHP(form.monthly_rent + form.management_fee)}</span></p>
          </div>
        )}

        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <button onClick={handleSave} disabled={!form.unit_id || !form.start_date || !form.end_date || (!form.tenant_id && form.tenant_type === 'existing')}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
            <Save className="w-4 h-4" />계약 등록
          </button>
          <Link href="/leases" className="px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground">취소</Link>
        </div>
      </div>
    </div>
  );
}

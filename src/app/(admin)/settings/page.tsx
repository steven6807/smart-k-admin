'use client';

import { useState } from 'react';
import { Globe, DollarSign, Bell, Shield, RotateCcw, Database } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useAppStore } from '@/lib/api/store';
import { toast } from '@/components/ui/toast';
import { ConfirmDialog } from '@/components/ui/dialog';

export default function SettingsPage() {
  const user = useAuthStore(s => s.user);
  const resetToSeed = useAppStore(s => s.resetToSeed);
  const [showReset, setShowReset] = useState(false);

  function handleReset() {
    resetToSeed();
    toast('success', '모든 데이터가 초기 상태로 복원되었습니다.');
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">설정</h1>
        <p className="text-sm text-muted-foreground mt-1">시스템 설정 및 환경 구성</p>
      </div>

      {/* Language */}
      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <Globe className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold">언어 설정</h3>
        </div>
        <select className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
          <option value="ko">한국어 (Korean)</option>
          <option value="en">English</option>
          <option value="fil">Filipino</option>
        </select>
        <p className="text-xs text-muted-foreground mt-2">UI 표시 언어를 선택합니다.</p>
      </div>

      {/* Currency */}
      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <DollarSign className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold">통화 설정</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">기본 통화</label>
            <select className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-white">
              <option value="PHP">PHP (Philippine Peso)</option>
              <option value="KRW">KRW (Korean Won)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">PHP → KRW 환율</label>
            <input type="number" defaultValue={24.5} step={0.1} className="w-full px-3 py-2.5 border border-border rounded-lg text-sm" />
            <p className="text-xs text-muted-foreground mt-1">1 PHP = 24.5 KRW (수동 설정)</p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <Bell className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold">알림 설정</h3>
        </div>
        <div className="space-y-3">
          {[
            { label: '계약 만기 알림 (D-30, D-14, D-7)', checked: true },
            { label: '납부 기한 알림 (D-3)', checked: true },
            { label: '연체 알림', checked: true },
            { label: '유지보수 요청 알림', checked: true },
            { label: '안전점검 비상 알림 (유틸리티 0)', checked: true },
          ].map((item, i) => (
            <label key={i} className="flex items-center justify-between py-2">
              <span className="text-sm">{item.label}</span>
              <input type="checkbox" defaultChecked={item.checked} className="w-4 h-4 rounded" />
            </label>
          ))}
        </div>
      </div>

      {/* Admin */}
      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold">관리자 계정</h3>
        </div>
        <div className="text-sm text-muted-foreground space-y-1">
          <p>이름: <span className="text-foreground font-medium">{user?.name}</span></p>
          <p>이메일: <span className="text-foreground font-medium">{user?.email}</span></p>
          <p>역할: <span className="text-foreground font-medium">{
            user?.role === 'super_admin' ? 'Super Admin' : user?.role === 'admin' ? 'Manager' : 'Staff'
          }</span></p>
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <Database className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold">데이터 관리</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-3">
          데이터를 초기 상태(시드 데이터)로 복원합니다. 추가/수정한 모든 데이터가 삭제됩니다.
        </p>
        <button onClick={() => setShowReset(true)}
          className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors">
          <RotateCcw className="w-4 h-4" />데이터 초기화
        </button>
      </div>

      <ConfirmDialog
        open={showReset}
        onClose={() => setShowReset(false)}
        onConfirm={handleReset}
        title="데이터 초기화"
        message="모든 데이터가 초기 상태로 복원됩니다. 추가하거나 수정한 계약, 납부, 유지보수 데이터가 모두 삭제됩니다. 계속하시겠습니까?"
        confirmLabel="초기화 실행"
        variant="danger"
      />
    </div>
  );
}

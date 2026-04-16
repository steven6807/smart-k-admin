'use client';

import { useState, useEffect } from 'react';
import { Menu, Bell, User, LogOut, X, Wrench, FileText, Car, AlertTriangle, Megaphone } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useAppStore } from '@/lib/api/store';
import { useLangStore, useT, Lang } from '@/stores/lang-store';
import { useRouter } from 'next/navigation';
import { cn, formatDate } from '@/lib/utils';

interface HeaderProps {
  onMenuClick: () => void;
}

interface NotifItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  time: string;
  type: 'danger' | 'warning' | 'info' | 'success';
  href?: string;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const lang = useLangStore(s => s.lang);
  const setLang = useLangStore(s => s.setLang);
  const t = useT();
  const [showPanel, setShowPanel] = useState(false);

  // 실시간 알림 데이터 생성
  const leases = useAppStore(s => s.leases);
  const payments = useAppStore(s => s.payments);
  const maintenanceRequests = useAppStore(s => s.maintenanceRequests);
  const utilityChecks = useAppStore(s => s.utilityChecks);
  const notices = useAppStore(s => s.notices);

  const notifications: NotifItem[] = [];

  // 비상: 유틸리티 사용량 0
  const emergencies = utilityChecks.filter(c => c.is_emergency);
  if (emergencies.length > 0) {
    notifications.push({
      id: 'emergency', icon: <AlertTriangle className="w-4 h-4 text-red-600" />,
      title: `비상: 유틸리티 0 감지 (${emergencies.length}건)`,
      desc: '전기/수도 사용량이 없는 세대가 있습니다. 즉시 확인 필요.',
      time: '즉시', type: 'danger', href: '/inspections',
    });
  }

  // 만기 임박 계약
  const today = new Date();
  const expiringLeases = leases.filter(l => {
    if (l.status !== 'active') return false;
    const end = new Date(l.end_date);
    const diff = (end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 30;
  });
  if (expiringLeases.length > 0) {
    notifications.push({
      id: 'expiring', icon: <FileText className="w-4 h-4 text-yellow-600" />,
      title: `만기 임박 계약 ${expiringLeases.length}건`,
      desc: '30일 이내 만료 예정. 갱신 또는 해지 처리 필요.',
      time: '오늘', type: 'warning', href: '/leases',
    });
  }

  // 미처리 유지보수
  const openMaint = maintenanceRequests.filter(m => m.status === 'open');
  if (openMaint.length > 0) {
    notifications.push({
      id: 'maint', icon: <Wrench className="w-4 h-4 text-blue-600" />,
      title: `접수 대기 민원 ${openMaint.length}건`,
      desc: openMaint[0]?.title || '새 민원이 접수되었습니다.',
      time: openMaint[0]?.created_at || '', type: 'info', href: '/maintenance',
    });
  }

  // 연체 납부
  const overdue = payments.filter(p => p.status === 'overdue');
  if (overdue.length > 0) {
    notifications.push({
      id: 'overdue', icon: <AlertTriangle className="w-4 h-4 text-orange-600" />,
      title: `연체 ${overdue.length}건`,
      desc: '납부 기한이 지난 미수금이 있습니다.',
      time: '확인 필요', type: 'warning', href: '/payments',
    });
  }

  // 최신 공지
  if (notices.length > 0) {
    notifications.push({
      id: 'notice', icon: <Megaphone className="w-4 h-4 text-purple-600" />,
      title: `공지사항 ${notices.length}건`,
      desc: notices[0]?.title || '',
      time: notices[0]?.created_at || '', type: 'info', href: '/notices',
    });
  }

  function handleLogout() { logout(); router.push('/login'); }

  const roleLabels: Record<string, string> = { super_admin: 'Super Admin', admin: 'Manager', staff: 'Staff' };
  const typeColors = {
    danger: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200',
    success: 'bg-green-50 border-green-200',
  };

  return (
    <header className="h-16 bg-white border-b border-border flex items-center justify-between px-4 lg:px-6 relative">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden p-2 hover:bg-muted rounded-lg">
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold text-foreground hidden sm:block">{t('header.title')}</h2>
      </div>

      <div className="flex items-center gap-2">
        <select value={lang} onChange={e => setLang(e.target.value as Lang)}
          className="text-sm bg-muted px-2 py-1.5 rounded-lg border-0 text-foreground cursor-pointer">
          <option value="ko">한국어</option><option value="en">English</option><option value="fil">Filipino</option>
        </select>

        {/* Notifications Bell */}
        <div className="relative">
          <button onClick={() => setShowPanel(!showPanel)} className="relative p-2 hover:bg-muted rounded-lg">
            <Bell className="w-5 h-5 text-muted-foreground" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-destructive rounded-full text-[9px] text-white font-bold flex items-center justify-center">
                {notifications.length}
              </span>
            )}
          </button>

          {/* Panel */}
          {showPanel && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowPanel(false)} />
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-border rounded-xl shadow-xl z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
                  <h3 className="text-sm font-semibold">알림 ({notifications.length})</h3>
                  <button onClick={() => setShowPanel(false)} className="p-1 hover:bg-muted rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <Bell className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">새 알림이 없습니다</p>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <button key={n.id} onClick={() => { if (n.href) router.push(n.href); setShowPanel(false); }}
                        className={cn('w-full text-left px-4 py-3 border-b border-border/50 hover:bg-muted/30 transition-colors flex gap-3', n.type === 'danger' && 'bg-red-50/50')}>
                        <div className="flex-shrink-0 mt-0.5">{n.icon}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground">{n.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{n.desc}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">{n.time}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User */}
        <div className="flex items-center gap-2 pl-2 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium">{user?.name || 'Guest'}</p>
            <p className="text-xs text-muted-foreground">{user ? roleLabels[user.role] || user.role : ''}</p>
          </div>
          <button onClick={handleLogout} className="p-1.5 hover:bg-red-50 rounded-lg text-muted-foreground hover:text-red-600 transition-colors" title={t('header.logout')}>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

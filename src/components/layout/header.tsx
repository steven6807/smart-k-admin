'use client';

import { Menu, Bell, User, LogOut } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useLangStore, useT, Lang } from '@/stores/lang-store';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const lang = useLangStore(s => s.lang);
  const setLang = useLangStore(s => s.setLang);
  const t = useT();

  function handleLogout() {
    logout();
    router.push('/login');
  }

  const roleLabels: Record<string, string> = {
    super_admin: 'Super Admin',
    admin: 'Manager',
    staff: 'Staff',
  };

  return (
    <header className="h-16 bg-white border-b border-border flex items-center justify-between px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden p-2 hover:bg-muted rounded-lg">
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold text-foreground hidden sm:block">
          {t('header.title')}
        </h2>
      </div>

      <div className="flex items-center gap-2">
        {/* Language Selector */}
        <select
          value={lang}
          onChange={e => setLang(e.target.value as Lang)}
          className="text-sm bg-muted px-2 py-1.5 rounded-lg border-0 text-foreground cursor-pointer"
        >
          <option value="ko">한국어</option>
          <option value="en">English</option>
          <option value="fil">Filipino</option>
        </select>

        {/* Notifications */}
        <button className="relative p-2 hover:bg-muted rounded-lg">
          <Bell className="w-5 h-5 text-muted-foreground" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 pl-2 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium">{user?.name || 'Guest'}</p>
            <p className="text-xs text-muted-foreground">{user ? roleLabels[user.role] || user.role : ''}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 hover:bg-red-50 rounded-lg text-muted-foreground hover:text-red-600 transition-colors"
            title={t('header.logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

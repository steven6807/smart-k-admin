'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useT } from '@/stores/lang-store';
import {
  LayoutDashboard, Building2, DoorOpen, FileText,
  CreditCard, Wrench, BarChart3, Settings, X, ChevronLeft, Shield,
  Megaphone, Car, History, Brain,
} from 'lucide-react';

const menuItems = [
  { href: '/dashboard', tKey: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/buildings', tKey: 'nav.buildings', icon: Building2 },
  { href: '/units', tKey: 'nav.units', icon: DoorOpen },
  { href: '/leases', tKey: 'nav.leases', icon: FileText },
  { href: '/payments', tKey: 'nav.payments', icon: CreditCard },
  { href: '/notices', tKey: 'nav.notices', icon: Megaphone },
  { href: '/inspections', tKey: 'nav.inspections', icon: Shield },
  { href: '/maintenance', tKey: 'nav.maintenance', icon: Wrench },
  { href: '/parking', tKey: 'nav.parking', icon: Car },
  { href: '/ai', tKey: 'nav.ai', icon: Brain },
  { href: '/reports', tKey: 'nav.reports', icon: BarChart3 },
  { href: '/audit', tKey: 'nav.audit', icon: History },
  { href: '/settings', tKey: 'nav.settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const t = useT();

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full bg-white border-r border-border flex flex-col transition-transform duration-200 ease-in-out',
          'w-[260px]',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground leading-tight">Smart-K</h1>
              <p className="text-[10px] text-muted-foreground leading-tight">Aperito Tower</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {menuItems.map(item => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span>{t(item.tKey)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="text-xs text-muted-foreground">
            <p>SPACE 888 INC.</p>
            <p>Smart-K v1.0</p>
          </div>
        </div>
      </aside>
    </>
  );
}

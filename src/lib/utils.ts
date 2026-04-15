import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// PHP → KRW 환율 (고정, 나중에 API 연동)
const PHP_TO_KRW = 24.5;

export function formatPHP(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatKRW(amountPHP: number): string {
  const krw = amountPHP * PHP_TO_KRW;
  return `₩${Math.round(krw).toLocaleString('ko-KR')}`;
}

export function formatCurrency(amountPHP: number, showKRW = true): string {
  if (showKRW) {
    return `${formatPHP(amountPHP)} (${formatKRW(amountPHP)})`;
  }
  return formatPHP(amountPHP);
}

export function getDDay(dateStr: string): number {
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    occupied: '#22C55E',
    vacant: '#EF4444',
    maintenance: '#6B7280',
    active: '#22C55E',
    expired: '#EF4444',
    terminated: '#6B7280',
    pending: '#F59E0B',
    paid: '#22C55E',
    overdue: '#EF4444',
    partial: '#F59E0B',
  };
  return colors[status] || '#6B7280';
}

export function getStatusBadgeClass(status: string): string {
  const classes: Record<string, string> = {
    occupied: 'bg-green-100 text-green-700',
    vacant: 'bg-red-100 text-red-700',
    maintenance: 'bg-gray-100 text-gray-700',
    active: 'bg-green-100 text-green-700',
    expired: 'bg-red-100 text-red-700',
    terminated: 'bg-gray-100 text-gray-700',
    pending: 'bg-yellow-100 text-yellow-700',
    paid: 'bg-green-100 text-green-700',
    overdue: 'bg-red-100 text-red-700',
    partial: 'bg-yellow-100 text-yellow-700',
    open: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-yellow-100 text-yellow-700',
    done: 'bg-green-100 text-green-700',
    closed: 'bg-gray-100 text-gray-700',
  };
  return classes[status] || 'bg-gray-100 text-gray-700';
}

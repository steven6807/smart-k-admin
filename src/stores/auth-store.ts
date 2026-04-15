'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/lib/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

// 기본 관리자 계정 (나중에 Supabase Auth로 전환)
const ADMIN_ACCOUNTS: Array<User & { password: string }> = [
  { id: 'u1', name: 'Admin', email: 'admin@space888.ph', password: 'admin123', role: 'super_admin', language: 'ko', is_active: true, created_at: '2025-01-01' },
  { id: 'u2', name: 'Manager Kim', email: 'kim@space888.ph', password: 'manager123', role: 'admin', language: 'ko', is_active: true, created_at: '2025-01-01' },
  { id: 'u3', name: 'Staff Maria', email: 'maria@space888.ph', password: 'staff123', role: 'staff', language: 'en', is_active: true, created_at: '2025-06-01' },
];

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      login: (email: string, password: string) => {
        const account = ADMIN_ACCOUNTS.find(
          a => a.email === email && a.password === password && a.is_active
        );
        if (account) {
          const { password: _, ...user } = account;
          set({ user, isAuthenticated: true });
          return true;
        }
        return false;
      },

      logout: () => {
        set({ user: null, isAuthenticated: false });
      },
    }),
    { name: 'smart-k-auth' }
  )
);

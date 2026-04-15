'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { useAppStore } from '@/lib/api/store';
import AppLayout from '@/components/layout/app-layout';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const loaded = useAppStore(s => s._loaded);
  const loadFromSupabase = useAppStore(s => s.loadFromSupabase);
  const seedIfEmpty = useAppStore(s => s.seedIfEmpty);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [hydrated, isAuthenticated, router]);

  // Load data from Supabase on mount
  useEffect(() => {
    if (isAuthenticated && !loaded) {
      seedIfEmpty().then(() => loadFromSupabase());
    }
  }, [isAuthenticated, loaded, seedIfEmpty, loadFromSupabase]);

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!loaded) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
          <p className="text-sm text-muted-foreground">Supabase에서 데이터 로딩 중...</p>
        </div>
      </AppLayout>
    );
  }

  return <AppLayout>{children}</AppLayout>;
}

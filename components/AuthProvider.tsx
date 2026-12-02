'use client';

import { useEffect } from 'react';
import { onIdTokenChanged, signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (!user) {
        await fetch('/api/auth/session', { method: 'DELETE' });
        return;
      }

      const token = await user.getIdToken();
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (res.status === 401 || res.status === 403) {
        await signOut(auth);
        return;
      }

      if (res.ok) {
        router.refresh();
      }
    });

    return () => unsubscribe();
  }, [router]);

  return <>{children}</>;
}

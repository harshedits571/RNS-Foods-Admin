'use client';

import { useEffect, useRef } from 'react';
import { onIdTokenChanged, signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const wasSignedInRef = useRef<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (user) {
        const isFirstSignIn = wasSignedInRef.current === false;
        wasSignedInRef.current = true;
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
        if (isFirstSignIn) {
          routerRef.current.refresh();
        }
      } else {
        const hadUser = wasSignedInRef.current === true;
        wasSignedInRef.current = false;
        if (hadUser) {
          await fetch('/api/auth/session', { method: 'DELETE' });
          routerRef.current.refresh();
        }
      }
    });

    return () => unsubscribe();
  }, []);

  return <>{children}</>;
}

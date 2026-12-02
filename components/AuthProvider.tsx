"use client";

import { useEffect, useRef } from "react";
import { onIdTokenChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/config";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const lastSyncedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (!user) {
        lastSyncedTokenRef.current = null;
        await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
        return;
      }

      const token = await user.getIdToken();
      if (lastSyncedTokenRef.current === token) {
        return;
      }

      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      if (res.status === 401 || res.status === 403) {
        lastSyncedTokenRef.current = null;
        await signOut(auth);
        return;
      }

      if (res.ok) {
        lastSyncedTokenRef.current = token;
      }
    });

    return () => unsubscribe();
  }, []);

  return <>{children}</>;
}

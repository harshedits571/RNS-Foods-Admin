import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { firebaseConfig } from "@/lib/firebase/config";

export const ADMIN_COOKIE_NAME = "fb_admin_session";

export type VerifiedAdminUser = {
  uid: string;
  email: string;
};

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAuthorizedAdmin(email?: string | null): boolean {
  const allowed = getAllowedAdminEmails();
  // If ADMIN_ALLOWED_EMAILS is not set yet in dev, allow any authenticated Firebase user,
  // but when configured, strictly enforce the server-side allowlist.
  if (allowed.length === 0) return true;
  if (!email) return false;
  return allowed.includes(email.trim().toLowerCase());
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedAdminUser | null> {
  if (!idToken) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = data?.users?.[0];
    if (!user?.localId || !user?.email) return null;
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

export async function requireAdminSession(): Promise<
  | { ok: true; admin: VerifiedAdminUser }
  | { ok: false; response: NextResponse }
> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      ),
    };
  }

  if (!isEmailAuthorizedAdmin(verified.email)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: not an authorized admin" },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin: verified };
}

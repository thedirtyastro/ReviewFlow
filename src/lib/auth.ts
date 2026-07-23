import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import type { SessionUser } from "./types";

const COOKIE_NAME = "rf_session";
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "reviewflow-ai-dev-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function issueSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({
    sub: user.id,
    email: user.email,
    role: user.role,
    businessId: user.businessId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function readSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      id: payload.sub as string,
      email: payload.email as string,
      name: null,
      role: payload.role as "SUPER_ADMIN" | "BUSINESS_ADMIN",
      businessId: (payload.businessId as string) || null,
    };
  } catch {
    return null;
  }
}

/** Requires an authenticated Business Admin session. Throws if not. */
export async function requireBusinessAdmin(): Promise<SessionUser & { businessId: string }> {
  const session = await readSession();
  if (!session || session.role !== "BUSINESS_ADMIN" || !session.businessId) {
    throw new Error("UNAUTHORIZED");
  }
  return session as SessionUser & { businessId: string };
}

/** Requires an authenticated Super Admin session. Throws if not. */
export async function requireSuperAdmin(): Promise<SessionUser> {
  const session = await readSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

/** Legacy: requires any admin session */
export async function requireAdmin(): Promise<SessionUser> {
  const session = await readSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

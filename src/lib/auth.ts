import { cookies } from "next/headers";
import { createHmac } from "crypto";

const SESSION_SECRET = process.env.SESSION_SECRET || "change-me";
const COOKIE_NAME = "ccc_session";

export function signToken(payload: string): string {
  const hmac = createHmac("sha256", SESSION_SECRET);
  hmac.update(payload);
  return `${payload}.${hmac.digest("hex")}`;
}

export function verifyToken(token: string): boolean {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return false;
  const payload = token.slice(0, lastDot);
  const expected = signToken(payload);
  return token === expected;
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME);
  if (!session?.value) return false;
  return verifyToken(session.value);
}

export async function getGitHubUsername(): Promise<string | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME);
  if (!session?.value) return null;
  if (!verifyToken(session.value)) return null;

  const payload = session.value.split(".")[0];
  const match = payload.match(/^github_(.+?)_\d+$/);
  return match ? match[1] : null;
}

export function getSessionCookieName(): string {
  return COOKIE_NAME;
}

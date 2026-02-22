import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  console.error("SESSION_SECRET is not set. Authentication will reject all requests.");
}
const COOKIE_NAME = "ccc_session";

export function signToken(payload: string): string {
  if (!SESSION_SECRET) throw new Error("SESSION_SECRET not configured");
  const hmac = createHmac("sha256", SESSION_SECRET);
  hmac.update(payload);
  return `${payload}.${hmac.digest("hex")}`;
}

export function verifyToken(token: string): boolean {
  if (!SESSION_SECRET) return false;
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return false;
  const payload = token.slice(0, lastDot);
  const expected = signToken(payload);
  if (token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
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

export function getBaseUrl(request: NextRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  const proto = host.includes("localhost") ? "http" : "https";
  return `${proto}://${host}`;
}

export function isSecureContext(request: NextRequest): boolean {
  const host = request.headers.get("host") || "";
  return !host.includes("localhost") && !host.startsWith("127.0.0.1");
}

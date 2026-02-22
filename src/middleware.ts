import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "ccc_session";

async function verifyToken(token: string, secret: string): Promise<boolean> {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return false;
  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const expected = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // Constant-time comparison to prevent timing attacks
  if (signature.length !== expected.length) return false;
  const sigBytes = encoder.encode(signature);
  const expBytes = encoder.encode(expected);
  let mismatch = 0;
  for (let i = 0; i < sigBytes.length; i++) {
    mismatch |= sigBytes[i] ^ expBytes[i];
  }
  return mismatch === 0;
}

const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/callback",
  "/api/auth/logout",
  "/api/health",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname === p)) {
    return NextResponse.next();
  }

  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/icons/") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".ico") ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".webmanifest") ||
    pathname === "/sw.js"
  ) {
    return NextResponse.next();
  }

  const session = request.cookies.get(COOKIE_NAME);
  if (session?.value) {
    const secret = process.env.SESSION_SECRET;
    if (!secret) {
      console.error("SESSION_SECRET not set in environment");
      return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
    }
    const valid = await verifyToken(session.value, secret);
    if (valid) {
      return NextResponse.next();
    }
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

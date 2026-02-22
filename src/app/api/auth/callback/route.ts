import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || "";
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || "";
const ALLOWED_USERS = (process.env.GITHUB_ALLOWED_USERS || "").split(",").map(s => s.trim()).filter(Boolean);
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const COOKIE_NAME = "ccc_session";

function signToken(payload: string): string {
  if (!SESSION_SECRET) throw new Error("SESSION_SECRET not configured");
  const hmac = createHmac("sha256", SESSION_SECRET);
  hmac.update(payload);
  return `${payload}.${hmac.digest("hex")}`;
}

function getBaseUrl(request: NextRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  const proto = host.includes("localhost") ? "http" : "https";
  return `${proto}://${host}`;
}

function isSecureContext(request: NextRequest): boolean {
  const host = request.headers.get("host") || "";
  return !host.includes("localhost") && !host.startsWith("127.0.0.1");
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = request.cookies.get("oauth_state")?.value;
  const baseUrl = getBaseUrl(request);

  if (!state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${baseUrl}/login?error=invalid_state`);
  }

  if (!code) {
    return NextResponse.redirect(`${baseUrl}/login?error=no_code`);
  }

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${baseUrl}/login?error=token_failed`);
    }

    const userRes = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${tokenData.access_token}`, "User-Agent": "ClawCommandCenter" },
    });

    const user = await userRes.json();

    if (ALLOWED_USERS.length > 0 && !ALLOWED_USERS.includes(user.login)) {
      return NextResponse.redirect(`${baseUrl}/login?error=unauthorized`);
    }

    const payload = `github_${user.login}_${Date.now()}`;
    const token = signToken(payload);

    const response = NextResponse.redirect(`${baseUrl}/`);
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: isSecureContext(request),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    response.cookies.delete("oauth_state");

    return response;
  } catch (err) {
    console.error("OAuth callback error:", err);
    return NextResponse.redirect(`${baseUrl}/login?error=server_error`);
  }
}

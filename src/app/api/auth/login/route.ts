import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || "";

function getBaseUrl(request: NextRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  const proto = host.includes("localhost") ? "http" : "https";
  return `${proto}://${host}`;
}

export async function GET(request: NextRequest) {
  if (!GITHUB_CLIENT_ID) {
    return NextResponse.json({ error: "GitHub OAuth not configured" }, { status: 500 });
  }

  const state = randomBytes(16).toString("hex");
  const baseUrl = getBaseUrl(request);
  const redirectUri = `${baseUrl}/api/auth/callback`;

  const githubUrl = new URL("https://github.com/login/oauth/authorize");
  githubUrl.searchParams.set("client_id", GITHUB_CLIENT_ID);
  githubUrl.searchParams.set("redirect_uri", redirectUri);
  githubUrl.searchParams.set("scope", "read:user");
  githubUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(githubUrl.toString());
  response.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}

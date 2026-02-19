import { NextRequest, NextResponse } from "next/server";

function getBaseUrl(request: NextRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  const proto = host.includes("localhost") ? "http" : "https";
  return `${proto}://${host}`;
}

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(`${getBaseUrl(request)}/login`);
  response.cookies.delete("ccc_session");
  return response;
}

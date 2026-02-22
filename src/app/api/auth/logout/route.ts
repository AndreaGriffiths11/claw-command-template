import { NextRequest, NextResponse } from "next/server";
import { getBaseUrl, getSessionCookieName } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(`${getBaseUrl(request)}/login`);
  response.cookies.delete(getSessionCookieName());
  return response;
}

import { NextRequest, NextResponse } from "next/server";

const unauthorized = () =>
  new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "Cache-Control": "private, no-store",
      "WWW-Authenticate": 'Basic realm="Home Money Diagnosis Admin", charset="UTF-8"',
      Vary: "Authorization"
    }
  });

const unavailable = () =>
  new NextResponse("Admin access is not configured.", {
    status: 503,
    headers: { "Cache-Control": "private, no-store", Vary: "Authorization" }
  });

function decodeBasicCredentials(value: string) {
  if (!value.startsWith("Basic ")) return null;
  try {
    const decoded = atob(value.slice(6).trim());
    const separator = decoded.indexOf(":");
    if (separator < 0) return null;
    return { username: decoded.slice(0, separator), password: decoded.slice(separator + 1) };
  } catch {
    return null;
  }
}

async function digest(value: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

async function secureEqual(actual: string, expected: string) {
  const [actualDigest, expectedDigest] = await Promise.all([digest(actual), digest(expected)]);
  let difference = 0;
  for (let index = 0; index < actualDigest.length; index += 1) {
    difference |= actualDigest[index] ^ expectedDigest[index];
  }
  return difference === 0;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const protectsAdmin =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");
  const protectsDiagnosisList = pathname === "/api/diagnoses" && request.method === "GET";

  if (!protectsAdmin && !protectsDiagnosisList) return NextResponse.next();

  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedUsername || !expectedPassword) return unavailable();

  const credentials = decodeBasicCredentials(request.headers.get("authorization") ?? "");
  if (!credentials) return unauthorized();

  const [usernameMatches, passwordMatches] = await Promise.all([
    secureEqual(credentials.username, expectedUsername),
    secureEqual(credentials.password, expectedPassword)
  ]);
  if (!usernameMatches || !passwordMatches) return unauthorized();

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Authorization");
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/api/diagnoses"]
};

import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createServerSessionCookie,
  getSessionCookieMaxAgeSeconds,
  verifyIdTokenAndGetUser,
} from "@/utils/serverAuth";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { logger } from "@/utils/logger";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`session:${ip}`, 20, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many authentication requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  try {
    const body = (await req.json()) as { idToken?: string };
    const idToken = body?.idToken;

    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json({ error: "Missing idToken" }, { status: 400 });
    }

    const verified = await verifyIdTokenAndGetUser(idToken);
    if (!verified) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 },
      );
    }

    const cookieValue = await createServerSessionCookie(idToken);
    const response = NextResponse.json({
      authenticated: true,
      uid: verified.uid,
      role: verified.role,
    });

    response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: getSessionCookieMaxAgeSeconds(),
    });

    return response;
  } catch (error) {
    logger.error("api/auth/session", "Failed to establish session", error);
    return NextResponse.json(
      { error: "Failed to establish session" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}

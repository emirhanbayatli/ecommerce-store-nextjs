import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifyIdTokenAndGetUser,
} from "@/utils/serverAuth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { idToken?: string };
    const idToken = body?.idToken;

    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json(
        { error: "Missing idToken" },
        { status: 400 },
      );
    }

    const verified = await verifyIdTokenAndGetUser(idToken);
    if (!verified) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      authenticated: true,
      uid: verified.uid,
      role: verified.role,
    });

    response.cookies.set(SESSION_COOKIE_NAME, idToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });

    return response;
  } catch {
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

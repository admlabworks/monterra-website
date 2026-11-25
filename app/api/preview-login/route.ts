import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { PREVIEW_COOKIE, expectedCookieValue } from "@/lib/preview-auth";

export async function POST(request: Request) {
  let password: unknown;
  try {
    const body = await request.json();
    password = body?.password;
  } catch {
    password = undefined;
  }

  const envPassword = process.env.PREVIEW_PASSWORD;
  if (!envPassword || typeof password !== "string") {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const a = createHash("sha256").update(password).digest();
  const b = createHash("sha256").update(envPassword).digest();
  if (!timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const value = expectedCookieValue();
  if (!value) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: PREVIEW_COOKIE,
    value,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res;
}

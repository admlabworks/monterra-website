import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isPreviewUnlocked, PREVIEW_COOKIE } from "./lib/preview-auth";

export function proxy(request: NextRequest) {
  if (isPreviewUnlocked(request.cookies.get(PREVIEW_COOKIE)?.value)) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL("/maintenance", request.url));
}

export const config = { matcher: "/" };

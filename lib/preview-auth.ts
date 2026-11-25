import { createHmac } from "node:crypto";

export const PREVIEW_COOKIE = "monterra_preview";

export function expectedCookieValue(): string | null {
  const secret = process.env.PREVIEW_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update("monterra-preview-granted").digest("hex");
}

export function isPreviewUnlocked(cookieValue: string | undefined): boolean {
  const expected = expectedCookieValue();
  if (!expected) return false;
  return cookieValue === expected;
}

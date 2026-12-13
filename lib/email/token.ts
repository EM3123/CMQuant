import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The confirmation link, with no database behind it.
 *
 * Nobody is added to the list by typing an address into a form - that would
 * let anyone sign up anyone. The form only sends a link, and the link carries
 * the address, an expiry and a signature made with a secret only the server
 * holds. Coming back with a valid one proves the owner of the inbox asked.
 */

export const MAX_EMAIL = 254;
/** Long enough to find the email a day or two later, short enough to go stale. */
export const TOKEN_TTL_SECONDS = 72 * 60 * 60;

/** A trimmed, lower-cased address, or null. Deliberately loose: the real test
 *  of an address is whether the confirmation arrives. */
export function cleanEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > MAX_EMAIL) return null;
  if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;.]{2,}$/.test(email)) return null;
  // Empty labels: a dot at either end of the domain, or two together.
  const domain = email.slice(email.indexOf("@") + 1);
  if (domain.startsWith(".") || domain.includes("..")) return null;
  return email;
}

function sign(email: string, expires: number, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${email}\n${expires}`).digest();
}

export function makeToken(email: string, secret: string, nowMs: number): string {
  const expires = Math.floor(nowMs / 1000) + TOKEN_TTL_SECONDS;
  const address = Buffer.from(email, "utf8").toString("base64url");
  return `${address}.${expires}.${sign(email, expires, secret).toString("base64url")}`;
}

/** The address a token vouches for, or null if it is forged, altered or old. */
export function readToken(token: unknown, secret: string, nowMs: number): string | null {
  if (typeof token !== "string" || token.length > 1024) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const expires = Number(parts[1]);
  if (!Number.isSafeInteger(expires) || expires * 1000 < nowMs) return null;

  const email = cleanEmail(Buffer.from(parts[0], "base64url").toString("utf8"));
  if (email === null) return null;

  const given = Buffer.from(parts[2], "base64url");
  const wanted = sign(email, expires, secret);
  // Compared in constant time, so a wrong guess does not reveal by its timing
  // how much of it was right.
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  return email;
}

/**
 * The inbox an address most likely lands in, for counting only. `a+x@` and
 * `a+y@` are one inbox almost everywhere, and Gmail ignores dots as well, so
 * without this the one-a-day limit below could be walked round by adding a
 * tag. Mail is still sent to the address as typed.
 */
export function inboxOf(email: string): string {
  const at = email.indexOf("@");
  let local = email.slice(0, at).split("+")[0];
  const domain = email.slice(at + 1);
  if (domain === "gmail.com" || domain === "googlemail.com") local = local.replace(/\./g, "");
  return `${local}@${domain === "googlemail.com" ? "gmail.com" : domain}`;
}

/** One key per inbox per day: asking twice sends one email, whoever asks. */
export function confirmKey(email: string, secret: string, dayKey: string): string {
  return `confirm-${createHmac("sha256", secret).update(`${dayKey}\n${inboxOf(email)}`).digest("hex").slice(0, 40)}`;
}

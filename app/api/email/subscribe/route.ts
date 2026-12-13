import { emailConfig } from "@/lib/email/config";
import { confirmMail } from "@/lib/email/content";
import { sendEmail } from "@/lib/email/resend";
import { cleanEmail, confirmKey, makeToken } from "@/lib/email/token";
import { todayKey } from "@/lib/daily";
import { SITE_URL } from "@/lib/site";

/**
 * Ask for the daily email. This adds nobody to anything: it sends one
 * confirmation link to the address, and only using that link subscribes it.
 *
 * There is no database here to rate-limit against, so abuse is bounded three
 * other ways. The form must be posted from this site. A hidden field catches
 * the bots that fill in everything. And the send carries a key built from the
 * inbox and the date, so Resend delivers at most one confirmation per inbox
 * per day no matter how many times, or by whom, it is requested.
 *
 * None of that stops a script from asking for a long list of different
 * addresses. The ceiling on that is Resend's own daily quota, and the real
 * answer is a per-IP rate limit on this path in Vercel's firewall: see the
 * runbook.
 */
export async function POST(request: Request) {
  const config = emailConfig();
  if (!config) return Response.json({ error: "email-disabled" }, { status: 503 });

  if (!sameOrigin(request)) return Response.json({ error: "bad-origin" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = cleanEmail(body?.email);
  if (email === null) return Response.json({ error: "bad-email" }, { status: 400 });

  // The trap field is invisible to people. A filled one gets the same answer
  // as a real request, so a bot learns nothing from it.
  if (typeof body?.website === "string" && body.website !== "") {
    return Response.json({ ok: true }, { status: 202 });
  }

  // Signed as of the start of the UTC day, not this instant, so every request
  // for an address on one day builds the very same email. Resend then sees a
  // repeat of a request it has already handled, not a new one under a used
  // key, and a second press of the button quietly succeeds.
  const dayStart = Math.floor(Date.now() / 86_400_000) * 86_400_000;
  const token = makeToken(email, config.secret, dayStart);
  const link = `${SITE_URL}/daily?confirm=${encodeURIComponent(token)}`;
  const sent = await sendEmail(
    fetch,
    config.apiKey,
    { ...confirmMail(link), from: config.from, to: email },
    confirmKey(email, config.secret, todayKey()),
  );
  // 409 is Resend saying this key was used today with a different body:
  // the same inbox under another spelling. A confirmation already went out,
  // which is all the caller needs to hear.
  if (!sent.ok && sent.status !== 409) {
    return Response.json({ error: "send-failed" }, { status: 502 });
  }

  // The same answer whether or not the address was already on the list: the
  // form must not become a way to find out who subscribes.
  return Response.json({ ok: true }, { status: 202 });
}

/** True when the browser says the request came from a page on this host. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

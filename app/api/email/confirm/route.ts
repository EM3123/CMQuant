import { emailConfig } from "@/lib/email/config";
import { createContact } from "@/lib/email/resend";
import { readToken } from "@/lib/email/token";

/**
 * Use a confirmation link: the address in a valid token goes on the list.
 *
 * A POST from a button, not a GET from the link itself. Mail scanners and
 * link previews open every link in an email, and a GET that subscribes would
 * let them confirm on the reader's behalf.
 */
export async function POST(request: Request) {
  const config = emailConfig();
  if (!config) return Response.json({ error: "email-disabled" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = readToken(body?.token, config.secret, Date.now());
  if (email === null) return Response.json({ error: "bad-token" }, { status: 400 });

  const added = await createContact(fetch, config.apiKey, email, config.segmentId);
  // 409 is "already there", which is what the reader wanted anyway.
  if (!added.ok && added.status !== 409) {
    return Response.json({ error: "subscribe-failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}

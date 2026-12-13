import "server-only";

/**
 * Everything the daily email needs, or null when any of it is missing.
 *
 * All four are required together. A half-configured mailer is worse than none:
 * it would take addresses it cannot write to, or send from an address that
 * bounces. So routes ask for the whole thing and answer 503 without it.
 */
export type EmailConfig = {
  /** Resend API key. A password: it lives in Vercel and nowhere else. */
  apiKey: string;
  /** The sender, e.g. `CMQuant <daily@your-domain>`. The domain must be verified in Resend. */
  from: string;
  /** The Resend segment that holds the subscribers. */
  segmentId: string;
  /** Signs confirmation links. Any long random string; changing it voids links already sent. */
  secret: string;
};

export function emailConfig(): EmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const segmentId = process.env.RESEND_SEGMENT_ID;
  const secret = process.env.EMAIL_SECRET;
  if (!apiKey || !from || !segmentId || !secret || secret.length < 24) return null;
  return { apiKey, from, segmentId, secret };
}

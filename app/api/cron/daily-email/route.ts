import { timingSafeEqual } from "node:crypto";
import { dailyGame, todayKey } from "@/lib/daily";
import { emailConfig } from "@/lib/email/config";
import { broadcastName, dailyMail } from "@/lib/email/content";
import { broadcastExists, sendBroadcast } from "@/lib/email/resend";

/**
 * Send today's reminder to the list. Called once a day by the schedule in
 * vercel.json, and by nothing else: Vercel signs its call with CRON_SECRET,
 * and a request without that secret is refused. With no secret set at all
 * the route refuses everyone, so it can never be left open by omission.
 *
 * Vercel may deliver a scheduled call twice. Each day's broadcast has the
 * date in its name, and a day that already has one is skipped - and if that
 * check cannot be made, nothing is sent, because one missed reminder is better
 * than two.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !authorised(request, secret)) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }

  const config = emailConfig();
  if (!config) return Response.json({ error: "email-disabled" }, { status: 503 });

  const dayKey = todayKey();
  const name = broadcastName(dayKey);

  const already = await broadcastExists(fetch, config.apiKey, name);
  if (!already.ok) return Response.json({ error: "check-failed" }, { status: 502 });
  if (already.value) return Response.json({ skipped: "already-sent", day: dayKey });

  const sent = await sendBroadcast(fetch, config.apiKey, {
    ...dailyMail(dailyGame(dayKey)),
    from: config.from,
    segmentId: config.segmentId,
    name,
  });
  if (!sent.ok) return Response.json({ error: "send-failed" }, { status: 502 });
  return Response.json({ sent: true, day: dayKey });
}

function authorised(request: Request, secret: string): boolean {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

import type { Mail } from "@/lib/email/content";

/**
 * The four Resend calls the daily email needs, over plain fetch.
 *
 * No SDK: it is four small JSON requests, and a dependency would be more code
 * than this file. `fetch` is passed in so the verify script can exercise every
 * path without touching the network.
 */

const API = "https://api.resend.com";

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;
export type Result<T> = { ok: true; value: T } | { ok: false; status: number };

async function call<T>(
  fetcher: Fetch,
  apiKey: string,
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<Result<T>> {
  try {
    const res = await fetcher(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        // Resend refuses requests that do not say who is calling.
        "User-Agent": "cmquant-daily/1.0",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, value: (await res.json()) as T };
  } catch {
    // The network, or a body that was not JSON. Either way nothing was sent
    // that the caller can rely on.
    return { ok: false, status: 0 };
  }
}

/** One email to one address. The key makes a repeat of the same request a no-op for a day. */
export function sendEmail(
  fetcher: Fetch,
  apiKey: string,
  mail: Mail & { from: string; to: string },
  idempotencyKey: string,
): Promise<Result<{ id: string }>> {
  return call(
    fetcher,
    apiKey,
    "POST",
    "/emails",
    { from: mail.from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text },
    { "Idempotency-Key": idempotencyKey },
  );
}

/** Put a confirmed address on the list. */
export function createContact(
  fetcher: Fetch,
  apiKey: string,
  email: string,
  segmentId: string,
): Promise<Result<{ id: string }>> {
  return call(fetcher, apiKey, "POST", "/contacts", {
    email,
    unsubscribed: false,
    segments: [{ id: segmentId }],
  });
}

type BroadcastList = { data?: { name?: string | null }[] };

/** Whether a broadcast with this name already exists, in any state. */
export async function broadcastExists(
  fetcher: Fetch,
  apiKey: string,
  name: string,
): Promise<Result<boolean>> {
  // The largest page Resend gives. One broadcast a day is sent, so this is
  // months of them whichever end the list starts from.
  const list = await call<BroadcastList>(fetcher, apiKey, "GET", "/broadcasts?limit=100");
  if (!list.ok) return list;
  return { ok: true, value: (list.value.data ?? []).some((b) => b.name === name) };
}

/** Create a broadcast to the segment and send it in the same call. */
export function sendBroadcast(
  fetcher: Fetch,
  apiKey: string,
  mail: Mail & { from: string; segmentId: string; name: string },
): Promise<Result<{ id: string }>> {
  return call(
    fetcher,
    apiKey,
    "POST",
    "/broadcasts",
    {
      segment_id: mail.segmentId,
      from: mail.from,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      name: mail.name,
      send: true,
    },
    // The name check before this call cannot stop two calls that arrive
    // together. Resend documents this header for single emails; if it honours
    // it here too, the second of a pair is dropped, and if not it is ignored.
    { "Idempotency-Key": mail.name },
  );
}

import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * The two emails CMQuant sends, as plain builders. Each returns a subject, an
 * HTML body and a text body; nothing here talks to the network.
 *
 * The HTML is the kind mail clients actually render: inline styles, no
 * images, no scripts, one link that matters.
 */

export type Mail = { subject: string; html: string; text: string };

/** Resend swaps this for each reader's own unsubscribe link when a broadcast is sent. */
export const UNSUBSCRIBE = "{{{RESEND_UNSUBSCRIBE_URL}}}";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function frame(inner: string, foot: string): string {
  return [
    `<div style="background:#0b0c10;padding:32px 16px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e5e9f0">`,
    `<div style="max-width:480px;margin:0 auto">`,
    `<p style="margin:0 0 24px;font-size:14px;letter-spacing:0.18em"><span style="color:#ef3a47">CM</span>QUANT</p>`,
    inner,
    `<p style="margin:32px 0 0;font-size:12px;line-height:1.6;color:#8b93a1">${foot}</p>`,
    `</div></div>`,
  ].join("");
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;border:1px solid #ef3a47;padding:12px 24px;color:#ef3a47;text-decoration:none;font-size:13px;letter-spacing:0.14em;text-transform:uppercase">${escapeHtml(label)}</a></p>`;
}

/** Sent once, to prove the address belongs to whoever typed it. */
export function confirmMail(link: string): Mail {
  const line = `Someone asked for the ${SITE_NAME} daily reminder at this address. If that was you, confirm below and the first one arrives tomorrow.`;
  const ignore = "If it was not you, ignore this email. Nothing more is sent unless the link is used, and it stops working in a few days.";
  return {
    subject: `Confirm your ${SITE_NAME} daily reminder`,
    html: frame(
      `<p style="margin:0;font-size:15px;line-height:1.6">${escapeHtml(line)}</p>${button(link, "Confirm")}`,
      escapeHtml(ignore),
    ),
    text: `${line}\n\nConfirm: ${link}\n\n${ignore}\n`,
  };
}

/** The daily reminder itself, sent to the whole list as one broadcast. */
export function dailyMail(game: { name: string; blurb: string }): Mail {
  const link = `${SITE_URL}/daily`;
  const line = "One attempt, and the same questions for everyone who plays today.";
  return {
    subject: `Today's daily: ${game.name}`,
    html: frame(
      `<p style="margin:0 0 8px;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#8b93a1">Today's daily</p>` +
        `<p style="margin:0;font-size:26px;line-height:1.2">${escapeHtml(game.name)}</p>` +
        `<p style="margin:12px 0 0;font-size:15px;line-height:1.6">${escapeHtml(game.blurb)} ${escapeHtml(line)}</p>` +
        button(link, "Play today's daily"),
      `You are getting this because you asked for the ${SITE_NAME} daily reminder. <a href="${UNSUBSCRIBE}" style="color:#8b93a1">Unsubscribe</a>`,
    ),
    text: `Today's daily: ${game.name}\n\n${game.blurb} ${line}\n\nPlay: ${link}\n\nYou are getting this because you asked for the ${SITE_NAME} daily reminder.\nUnsubscribe: ${UNSUBSCRIBE}\n`,
  };
}

/** The name a day's broadcast is filed under, which is also how a second send is spotted. */
export function broadcastName(dayKey: string): string {
  return `cmquant-daily-${dayKey}`;
}

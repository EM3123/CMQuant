// The daily reminder as a calendar file.
//
// Nothing here talks to a server. The player picks a time, we hand back an
// .ics file, and their own calendar app does the reminding - so there is no
// account, no email address and no push permission to ask for.
//
// Pure on purpose: no DOM, no clock. `now` comes in as an argument so the same
// input gives the same file, which is what the verify script leans on.

import { SITE_URL } from "@/lib/site";

export type ReminderOptions = {
  /** Local wall-clock hour, 0-23. */
  hour: number;
  /** Local wall-clock minute, 0-59. */
  minute: number;
  /** Only used for DTSTAMP and for the (irrelevant) first date. */
  now: Date;
  /** Where the reminder points. Defaults to the daily page. */
  url?: string;
};

const EVENT_MINUTES = 5;

// One fixed UID, deliberately. Importing a second file with a new time then
// replaces the first event in most calendars instead of stacking two reminders.
const UID = "daily-reminder@cm-quant.vercel.app";

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** YYYYMMDDTHHMMSS with no zone suffix: a floating time, so it fires at the
 *  same wall-clock time wherever the player happens to be. */
function floating(ms: number): string {
  const d = new Date(ms);
  return (
    `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`
  );
}

/** DTSTAMP is the one value that must be UTC, so it carries the Z. */
function utcStamp(d: Date): string {
  return `${floating(d.getTime())}Z`;
}

/** RFC 5545 TEXT escaping. Backslash first, or it would escape its own work. */
function escapeText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Folds a line at 75 octets (not characters), never inside a multi-byte
 *  character. Continuation lines start with one space, which counts. */
function fold(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const cp = ch.codePointAt(0)!;
    const size = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      out.push(out.length === 0 ? current : ` ${current}`);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(out.length === 0 ? current : ` ${current}`);
  return out;
}

export function dailyReminderIcs(opts: ReminderOptions): string {
  const { hour, minute, now } = opts;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError(`hour must be an integer from 0 to 23, got ${hour}`);
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError(`minute must be an integer from 0 to 59, got ${minute}`);
  }
  const url = opts.url ?? `${SITE_URL}/daily`;

  const start = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    hour,
    minute
  );
  const end = start + EVENT_MINUTES * 60_000;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CMQuant//Daily reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${UID}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${floating(start)}`,
    `DTEND:${floating(end)}`,
    "RRULE:FREQ=DAILY",
    `SUMMARY:${escapeText("CMQuant daily")}`,
    `DESCRIPTION:${escapeText(`Today's puzzle: ${url}`)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText("CMQuant daily")}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.flatMap(fold).join("\r\n") + "\r\n";
}

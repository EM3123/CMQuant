/**
 * Property test for the daily reminder calendar file.
 *
 * A calendar app that dislikes one byte of an .ics file drops the whole thing
 * silently, so the file is checked against the RFC 5545 rules that bite:
 * CRLF only, lines of at most 75 octets, balanced BEGIN/END, and each required
 * property present exactly once.
 */

import { dailyReminderIcs } from "../lib/reminder";

const failures: string[] = [];
const now = new Date(Date.UTC(2026, 11, 12, 15, 30, 45));
const octets = (s: string) => Buffer.byteLength(s, "utf8");

const urls = [undefined, "https://example.com/a,b;c?x=" + "long".repeat(40)];

for (let hour = 0; hour < 24; hour++) {
  for (const minute of [0, 1, 5, 30, 55, 59]) {
    for (const url of urls) {
      const tag = `${hour}:${minute}${url ? " long-url" : ""}`;
      const ics = dailyReminderIcs({ hour, minute, now, url });

      if (/(^|[^\r])\n/.test(ics) || /\r(?!\n)/.test(ics)) failures.push(`${tag}: bare LF or CR`);
      if (!ics.endsWith("\r\n")) failures.push(`${tag}: no final CRLF`);

      const lines = ics.split("\r\n");
      lines.pop(); // the empty string after the final CRLF
      for (const l of lines) {
        if (octets(l) > 75) failures.push(`${tag}: ${octets(l)} octets: ${l.slice(0, 30)}`);
      }

      // Unfold, then check structure on logical lines.
      const logical: string[] = [];
      for (const l of lines) {
        if (l.startsWith(" ") && logical.length) logical[logical.length - 1] += l.slice(1);
        else logical.push(l);
      }

      const stack: string[] = [];
      for (const l of logical) {
        if (l.startsWith("BEGIN:")) stack.push(l.slice(6));
        else if (l.startsWith("END:")) {
          if (stack.pop() !== l.slice(4)) failures.push(`${tag}: unbalanced ${l}`);
        }
      }
      if (stack.length) failures.push(`${tag}: unclosed ${stack.join(",")}`);

      const count = (prefix: string) => logical.filter((l) => l.startsWith(prefix)).length;
      for (const p of [
        "VERSION:2.0", "PRODID:", "UID:", "DTSTAMP:", "DTSTART:", "DTEND:",
        "RRULE:FREQ=DAILY", "SUMMARY:CMQuant daily", "URL:", "DESCRIPTION:Today",
        "ACTION:DISPLAY", "TRIGGER:PT0M", "BEGIN:VEVENT", "BEGIN:VALARM",
      ]) {
        if (count(p) !== 1) failures.push(`${tag}: ${p} appears ${count(p)} times`);
      }

      const start = logical.find((l) => l.startsWith("DTSTART:"))!;
      const want = /^DTSTART:\d{8}T(\d\d)(\d\d)00$/.exec(start);
      if (!want || Number(want[1]) !== hour || Number(want[2]) !== minute) {
        failures.push(`${tag}: DTSTART ${start}`);
      }
      if (!logical.includes("DTSTAMP:20261212T153045Z")) failures.push(`${tag}: DTSTAMP`);

      const desc = logical.find((l) => l.startsWith("DESCRIPTION:Today"))!;
      if (/[^\\][,;]/.test(desc.slice(12))) failures.push(`${tag}: unescaped , or ; in description`);

      if (ics !== dailyReminderIcs({ hour, minute, now, url })) failures.push(`${tag}: not deterministic`);
    }
  }
}

// A reminder at 23:58 ends after midnight; DTEND must roll the date.
{
  const ics = dailyReminderIcs({ hour: 23, minute: 58, now });
  if (!ics.includes("DTEND:20261213T000300")) failures.push("23:58 DTEND did not roll to next day");
}

for (const [hour, minute] of [[-1, 0], [24, 0], [0, -1], [0, 60], [1.5, 0], [0, 0.5], [NaN, 0], [0, NaN]]) {
  try {
    dailyReminderIcs({ hour, minute, now });
    failures.push(`${hour}:${minute} did not throw`);
  } catch (e) {
    if (!(e instanceof RangeError)) failures.push(`${hour}:${minute} threw a non-RangeError`);
  }
}

if (failures.length) {
  console.error(`verify-reminder: ${failures.length} failure(s)`);
  for (const f of failures.slice(0, 40)) console.error("  " + f);
  process.exit(1);
}
console.log("verify-reminder: ok");

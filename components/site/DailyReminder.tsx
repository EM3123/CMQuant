"use client";

import { useId, useState } from "react";
import { dailyReminderIcs } from "@/lib/reminder";

/**
 * A daily reminder that lives in the player's own calendar. The file is built
 * in the browser and handed straight to a download, so there is nothing to
 * sign up for and nothing to send anywhere.
 */
export function DailyReminder() {
  const id = useId();
  const [time, setTime] = useState("09:00");

  function download() {
    const [h, m] = time.split(":").map(Number);
    // An emptied time input gives "": better to do nothing than to download a
    // reminder for a time nobody chose.
    if (!Number.isInteger(h) || !Number.isInteger(m)) return;
    const ics = dailyReminderIcs({ hour: h, minute: m, now: new Date() });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "cmquant-daily.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Not straight away: Firefox and Safari can cancel a download whose URL
    // is revoked in the same tick as the click.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={id} className="text-[10px] uppercase tracking-[0.18em] text-secondary">
            Remind me at
          </label>
          <input
            id={id}
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="tabular min-h-11 rounded-control border border-hairline bg-transparent px-3 text-sm text-primary"
          />
        </div>
        <button
          type="button"
          onClick={download}
          className="min-h-11 rounded-control border border-hairline px-5 py-3 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-accent-ink hover:text-accent-ink"
        >
          Add to calendar
        </button>
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-muted">
        A repeating calendar event with a link to the daily. Nothing is sent to
        us and no email is needed.
      </p>
    </div>
  );
}

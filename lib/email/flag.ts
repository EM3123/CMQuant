/**
 * Whether the daily email is offered at all. Public, because the browser has
 * to know whether to draw the sign-up box. The keys that actually send mail
 * are server-only and checked again by every route: this flag alone sends
 * nothing.
 */
export const EMAIL_REMINDERS = process.env.NEXT_PUBLIC_EMAIL_REMINDERS === "on";

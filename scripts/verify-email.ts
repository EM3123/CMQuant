/**
 * Property test for the daily email: the signed confirmation link, the two
 * message bodies, and the four Resend calls against a fake network.
 *
 * Nothing here sends mail. What it proves is that a link cannot be forged,
 * altered or used late, that the bodies carry what they must, and that every
 * request goes to the right place with the right shape.
 *
 * It covers the library, not the three route handlers: their origin check,
 * secret check and status mapping were exercised by hand against a local
 * server, and are not re-run here.
 */
import { createRng } from "../lib/rng";
import { DAILY_ROTATION } from "../lib/daily";
import { broadcastName, confirmMail, dailyMail, UNSUBSCRIBE } from "../lib/email/content";
import {
  broadcastExists,
  createContact,
  sendBroadcast,
  sendEmail,
  type Fetch,
} from "../lib/email/resend";
import {
  TOKEN_TTL_SECONDS,
  cleanEmail,
  confirmKey,
  inboxOf,
  makeToken,
  readToken,
} from "../lib/email/token";

const failures: string[] = [];
const fail = (message: string) => failures.push(message);

const SECRET = "test-secret-that-is-long-enough-0123456789";
const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);

/* ----------------------------- addresses ---------------------------------- */

const GOOD = ["a@b.co", "First.Last+tag@Example.COM", "  padded@site.org  ", "x_y-z@sub.domain.io"];
const BAD = [
  "", "plain", "@no-local.com", "no-at.com", "a@b", "a@b.c", "two@@signs.com", "sp ace@x.com",
  "a@x.com\nBcc: evil@x.com", "a@x.com,b@x.com", "<a@x.com>", `"a"@x.com`, "a@x..com", "a@.x.com",
  `${"a".repeat(250)}@x.com`, 42, null, undefined, {},
];
for (const g of GOOD) {
  const out = cleanEmail(g);
  if (out === null) fail(`good address rejected: ${JSON.stringify(g)}`);
  else if (out !== out.trim().toLowerCase()) fail(`address not normalised: ${out}`);
}
for (const b of BAD) {
  if (cleanEmail(b) !== null) fail(`bad address accepted: ${JSON.stringify(b)}`);
}

/* ------------------------------- tokens ----------------------------------- */

const rng = createRng("verify-email");
const letters = "abcdefghijklmnopqrstuvwxyz0123456789";
const word = (n: number) =>
  Array.from({ length: n }, () => letters[Math.floor(rng() * letters.length)]).join("");

let tokens = 0;
for (let i = 0; i < 2000; i++) {
  const email = `${word(1 + Math.floor(rng() * 12))}@${word(3 + Math.floor(rng() * 8))}.com`;
  const token = makeToken(email, SECRET, NOW);
  tokens++;

  if (readToken(token, SECRET, NOW) !== email) fail(`round trip lost ${email}`);
  if (readToken(token, SECRET, NOW + (TOKEN_TTL_SECONDS - 1) * 1000) !== email) {
    fail(`token died early for ${email}`);
  }
  if (readToken(token, SECRET, NOW + (TOKEN_TTL_SECONDS + 1) * 1000) !== null) {
    fail(`token outlived its expiry for ${email}`);
  }
  if (readToken(token, `${SECRET}x`, NOW) !== null) fail(`wrong secret accepted for ${email}`);

  // Flip one character anywhere and the token must die.
  const at = Math.floor(rng() * token.length);
  const swapped = token[at] === "A" ? "B" : "A";
  const tampered = token.slice(0, at) + swapped + token.slice(at + 1);
  if (tampered !== token && readToken(tampered, SECRET, NOW) === email) {
    // The one harmless case: base64url ignores unused trailing bits, so a
    // change there can decode to the same bytes. Anything else is a forgery.
    const [a, e, s] = tampered.split(".");
    const [a0, e0, s0] = token.split(".");
    const sameBytes =
      e === e0 &&
      Buffer.from(a ?? "", "base64url").equals(Buffer.from(a0, "base64url")) &&
      Buffer.from(s ?? "", "base64url").equals(Buffer.from(s0, "base64url"));
    if (!sameBytes) fail(`tampered token accepted: ${tampered}`);
  }

  // Someone else's address with this signature.
  const [, exp, sig] = token.split(".");
  const forged = `${Buffer.from(`evil${email}`).toString("base64url")}.${exp}.${sig}`;
  if (readToken(forged, SECRET, NOW) !== null) fail("signature reused for another address");
  // A later expiry with this signature.
  const stretched = `${token.split(".")[0]}.${Number(exp) + 86400}.${sig}`;
  if (readToken(stretched, SECRET, NOW) !== null) fail("expiry extended without re-signing");
}
for (const junk of ["", "a.b", "a.b.c.d", "....", "x".repeat(5000), 7, null, undefined]) {
  if (readToken(junk, SECRET, NOW) !== null) fail(`junk token accepted: ${String(junk).slice(0, 20)}`);
}

if (confirmKey("a@b.co", SECRET, "2026-12-13") !== confirmKey("a@b.co", SECRET, "2026-12-13")) {
  fail("confirm key is not stable");
}
if (confirmKey("a@b.co", SECRET, "2026-12-13") === confirmKey("a@b.co", SECRET, "2026-12-14")) {
  fail("confirm key does not change with the day");
}
if (confirmKey("a@b.co", SECRET, "2026-12-13") === confirmKey("c@b.co", SECRET, "2026-12-13")) {
  fail("confirm key does not change with the address");
}
if (confirmKey("a@b.co", SECRET, "2026-12-13").length > 256) fail("confirm key too long for Resend");

// Spellings of one inbox share a key, so a tag cannot get round one-a-day.
const SAME_INBOX: [string, string][] = [
  ["sam@example.com", "sam+1@example.com"],
  ["sam+a@example.com", "sam+b+c@example.com"],
  ["samsmith@gmail.com", "sam.smith@gmail.com"],
  ["samsmith@gmail.com", "s.a.m.smith+x@googlemail.com"],
];
for (const [a, b] of SAME_INBOX) {
  if (confirmKey(a, SECRET, "2026-12-13") !== confirmKey(b, SECRET, "2026-12-13")) {
    fail(`one inbox, two keys: ${a} / ${b}`);
  }
}
// Dots only mean nothing at Gmail; elsewhere they are different people.
if (inboxOf("sam.smith@example.com") === inboxOf("samsmith@example.com")) {
  fail("dots stripped outside Gmail");
}

// Asked twice on one day, an address gets the very same link, so the second
// request is a repeat Resend recognises and not a clash under a used key.
const DAY = 86_400_000;
const dayStart = Math.floor(NOW / DAY) * DAY;
if (makeToken("a@b.co", SECRET, dayStart) !== makeToken("a@b.co", SECRET, Math.floor((NOW + 3_600_000) / DAY) * DAY)) {
  fail("two requests on one day built different links");
}
// And a link made at the start of a day still has two full days left at its end.
if (readToken(makeToken("a@b.co", SECRET, dayStart), SECRET, dayStart + DAY + 48 * 3_600_000 - 1000) !== "a@b.co") {
  fail("a link asked for late in the day has under 48 hours");
}

/* ------------------------------- bodies ----------------------------------- */

const link = "https://cm-quant.vercel.app/daily?confirm=abc.123.def";
const confirm = confirmMail(link);
if (!confirm.html.includes(link) || !confirm.text.includes(link)) fail("confirm mail lost its link");
if (confirm.html.includes(UNSUBSCRIBE)) fail("confirm mail has a broadcast-only variable");

for (const game of DAILY_ROTATION) {
  const mail = dailyMail(game);
  if (!mail.subject.includes(game.name)) fail(`subject missing game: ${game.name}`);
  for (const body of [mail.html, mail.text]) {
    if (!body.includes(UNSUBSCRIBE)) fail(`no unsubscribe link: ${game.name}`);
    if (!body.includes("https://cm-quant.vercel.app/daily")) fail(`no daily link: ${game.name}`);
  }
  // The site may not use the university's name or marks, and neither may its mail.
  if (/carnegie|\bcmu\b|tartan|scottie/i.test(`${mail.subject}${mail.html}${mail.text}`)) {
    fail(`university name in mail: ${game.name}`);
  }
  if (/<script|<img|javascript:/i.test(mail.html)) fail(`unsafe html: ${game.name}`);
}
const hostile = dailyMail({ name: `<b>"x"</b>&`, blurb: "<script>alert(1)</script>" });
if (hostile.html.includes("<script>") || hostile.html.includes("<b>")) fail("html not escaped");

if (broadcastName("2026-12-13") === broadcastName("2026-12-14")) fail("broadcast name ignores the day");

/* ------------------------------ Resend calls ------------------------------ */

type Call = { url: string; init: RequestInit };

function fake(status: number, json: unknown, calls: Call[]): Fetch {
  return async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(json), { status });
  };
}
const header = (c: Call, name: string) => (c.init.headers as Record<string, string>)[name];

async function network() {
  const mail = { ...confirm, from: "CMQuant <daily@example.com>", to: "a@b.co" };

  let calls: Call[] = [];
  const sent = await sendEmail(fake(200, { id: "e1" }, calls), "re_key", mail, "key-1");
  if (!sent.ok || sent.value.id !== "e1") fail("sendEmail did not report success");
  const c = calls[0];
  if (c.url !== "https://api.resend.com/emails" || c.init.method !== "POST") fail("sendEmail wrong target");
  if (header(c, "Authorization") !== "Bearer re_key") fail("sendEmail wrong auth header");
  if (!header(c, "User-Agent")) fail("sendEmail has no User-Agent (Resend answers 403)");
  if (header(c, "Idempotency-Key") !== "key-1") fail("sendEmail lost its idempotency key");
  const body = JSON.parse(String(c.init.body));
  if (body.from !== mail.from || body.to?.[0] !== "a@b.co" || !body.subject || !body.html || !body.text) {
    fail("sendEmail body is missing a field");
  }

  for (const status of [400, 401, 403, 422, 429, 500]) {
    const res = await sendEmail(fake(status, { message: "no" }, []), "re_key", mail, "k");
    if (res.ok || res.status !== status) fail(`sendEmail hid a ${status}`);
  }
  const thrown = await sendEmail(async () => { throw new Error("offline"); }, "re_key", mail, "k");
  if (thrown.ok || thrown.status !== 0) fail("sendEmail did not survive a network error");

  calls = [];
  await createContact(fake(200, { id: "c1" }, calls), "re_key", "a@b.co", "seg_1");
  const contact = JSON.parse(String(calls[0].init.body));
  if (calls[0].url !== "https://api.resend.com/contacts") fail("createContact wrong target");
  if (contact.email !== "a@b.co" || contact.unsubscribed !== false || contact.segments?.[0]?.id !== "seg_1") {
    fail("createContact body is wrong");
  }

  calls = [];
  const list = { data: [{ name: "cmquant-daily-2026-12-12" }, { name: null }, {}] };
  const no = await broadcastExists(fake(200, list, calls), "re_key", "cmquant-daily-2026-12-13");
  const yes = await broadcastExists(fake(200, list, []), "re_key", "cmquant-daily-2026-12-12");
  if (!no.ok || no.value !== false) fail("broadcastExists found one that is not there");
  if (!yes.ok || yes.value !== true) fail("broadcastExists missed one that is there");
  if (calls[0].init.method !== "GET" || calls[0].init.body !== undefined) fail("broadcast list is not a bare GET");
  const empty = await broadcastExists(fake(200, {}, []), "re_key", "x");
  if (!empty.ok || empty.value !== false) fail("broadcastExists broke on an empty list");
  const down = await broadcastExists(fake(500, {}, []), "re_key", "x");
  if (down.ok) fail("broadcastExists hid a failure, which would allow a double send");

  calls = [];
  const daily = dailyMail(DAILY_ROTATION[0]);
  await sendBroadcast(fake(200, { id: "b1" }, calls), "re_key", {
    ...daily,
    from: "CMQuant <daily@example.com>",
    segmentId: "seg_1",
    name: "cmquant-daily-2026-12-13",
  });
  const b = JSON.parse(String(calls[0].init.body));
  if (calls[0].url !== "https://api.resend.com/broadcasts") fail("sendBroadcast wrong target");
  if (b.segment_id !== "seg_1" || b.send !== true || b.name !== "cmquant-daily-2026-12-13") {
    fail("sendBroadcast body is wrong");
  }
  if (header(calls[0], "Idempotency-Key") !== "cmquant-daily-2026-12-13") {
    fail("sendBroadcast has no idempotency key");
  }
  if (!b.html.includes(UNSUBSCRIBE)) fail("broadcast went out without an unsubscribe link");
}

network().then(() => {
  console.log(`addresses checked ${GOOD.length + BAD.length}`);
  console.log(`tokens checked    ${tokens.toLocaleString()}`);
  console.log(`daily mails       ${DAILY_ROTATION.length}`);
  console.log(`failures          ${failures.length}`);
  if (failures.length > 0) {
    for (const f of failures.slice(0, 20)) console.log(`  - ${f}`);
    process.exit(1);
  }
});

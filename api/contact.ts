// "Leave a response" endpoint: a Vercel Function that validates a visitor's
// details and emails them to the site owner through Resend's REST API, as a
// branded HTML email with a plain-text fallback. When the sender is on your
// own verified domain, the visitor also gets a short confirmation email.
//
// Configuration lives only in environment variables (Vercel project settings,
// or .env.local for `npm run dev`). See .env.example.
//
//   RESEND_API_KEY      Resend API key. Without it, production refuses and
//                       development runs a dry run that logs instead of sending.
//   CONTACT_TO_EMAIL    Where responses are delivered (never sent to the client).
//   CONTACT_FROM_EMAIL  Verified sender, e.g. "Portfolio <hello@your-domain>".
//   ALLOWED_ORIGINS     Optional comma-separated origins allowed to post.
//   SITE_URL            Optional link used in the emails.
//   CONTACT_AUTOREPLY   Optional; "off" stops the visitor confirmation.
//
// This file has no relative imports on purpose: Vercel compiles it on its
// own, and the browser form imports the same validation rules from it.

export const LIMITS = {
  name: 100,
  email: 254,
  organisation: 120,
  role: 120,
  message: 1500,
  messageMin: 10,
  body: 10_000,
} as const;

/** Submissions faster than this after the form appeared are treated as bots. */
export const MIN_FILL_MS = 2500;

export interface ResponseInput {
  name: string;
  email: string;
  organisation: string;
  role: string;
  message: string;
  consent: boolean;
  /** Honeypot: hidden from people, so anything here came from a bot. */
  website?: string;
  /** Milliseconds between the form appearing and submit. */
  elapsedMs?: number;
}

export type ResponseField = "name" | "email" | "organisation" | "role" | "message" | "consent";
export type FieldErrors = Partial<Record<ResponseField, string>>;

export interface CleanResponse {
  name: string;
  email: string;
  organisation: string;
  role: string;
  message: string;
}

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

/** Plain text only: tags and angle brackets go, control characters go, whitespace is tidied. */
export function plainText(value: unknown, multiline = false): string {
  let s = typeof value === "string" ? value : "";
  // Control characters first (tabs and line breaks are handled as whitespace below).
  s = [...s.normalize("NFKC")]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return (code >= 32 && code !== 127) || ch === "\n" || ch === "\r" || ch === "\t";
    })
    .join("");
  s = s.replace(/<[^>]*>/g, " ").replace(/[<>]/g, " ");
  s = multiline
    ? s.replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n")
    : s.replace(/\s+/g, " ");
  return s.trim();
}

/** Shared by the browser form (for instant feedback) and the server (authoritative). */
export function validateResponse(input: Partial<ResponseInput>): { ok: true; value: CleanResponse } | { ok: false; errors: FieldErrors } {
  const value: CleanResponse = {
    name: plainText(input.name),
    email: plainText(input.email).toLowerCase(),
    organisation: plainText(input.organisation),
    role: plainText(input.role),
    message: plainText(input.message, true),
  };
  const errors: FieldErrors = {};

  if (!value.name) errors.name = "Please enter your name.";
  else if (value.name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  if (!value.email) errors.email = "Please enter your email so I can reply.";
  else if (value.email.length > LIMITS.email || !EMAIL.test(value.email)) errors.email = "That email address doesn't look right.";

  if (value.organisation.length > LIMITS.organisation) errors.organisation = `Please keep this under ${LIMITS.organisation} characters.`;
  if (value.role.length > LIMITS.role) errors.role = `Please keep this under ${LIMITS.role} characters.`;

  if (!value.message) errors.message = "Please write a short message.";
  else if (value.message.length < LIMITS.messageMin) errors.message = `Please write at least ${LIMITS.messageMin} characters.`;
  else if (value.message.length > LIMITS.message) errors.message = `Please keep the message under ${LIMITS.message} characters.`;

  if (input.consent !== true) errors.consent = "Please agree to be contacted back.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

export interface ContactEnv {
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
  /** Link used in the emails. Defaults to the first allowed origin, then this deployment. */
  SITE_URL?: string;
  /** "off" stops the confirmation email to visitors. */
  CONTACT_AUTOREPLY?: string;
  /** "production" on Vercel's production deployment. */
  VERCEL_ENV?: string;
  NODE_ENV?: string;
}

export interface ContactDeps {
  fetch: typeof fetch;
  now: () => number;
  log: (message: string) => void;
}

// Best-effort rate limiting. Serverless instances don't share memory, so this
// stops bursts from one client on one instance; for a hard limit add a rate
// limiting rule in Vercel's firewall or Cloudflare.
const WINDOW_MS = 10 * 60 * 1000;
const PER_CLIENT = 5;
const PER_INSTANCE = 60;
const hits = new Map<string, number[]>();
let instanceHits: number[] = [];

export function resetRateLimits() {
  hits.clear();
  instanceHits = [];
}

function rateLimited(client: string, now: number): boolean {
  const recent = (hits.get(client) ?? []).filter((t) => now - t < WINDOW_MS);
  instanceHits = instanceHits.filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_CLIENT || instanceHits.length >= PER_INSTANCE) {
    hits.set(client, recent);
    return true;
  }
  recent.push(now);
  instanceHits.push(now);
  hits.set(client, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

function clientId(request: Request): string {
  // Cloudflare sits in front of the site, so its header is the real client.
  const h = request.headers;
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

// ---------------------------------------------------------------------------
// Email templates. Table layout and inline styles only, so they render the
// same in Gmail, Outlook and Apple Mail. Colours follow the site's palette.
// ---------------------------------------------------------------------------

const C = {
  paper: "#f1e6cf",
  card: "#f8f0de",
  line: "#e4d3b2",
  ink: "#2e2a24",
  soft: "#6e6253",
  faint: "#9a8c78",
  amber: "#d4772a",
};
const FONT = "'SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace";

/** Everything interpolated into HTML goes through this. */
export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** "Devansh Lamba <devansh@devanshlamba.in>" → "Devansh Lamba"; a bare address → "". */
export function senderName(from: string): string {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<[^>]+>\s*$/);
  return m ? m[1].trim() : "";
}

const senderAddress = (from: string) => (from.match(/<([^>]+)>/)?.[1] ?? from).trim().toLowerCase();

/** Resend's shared test sender only delivers to the account owner, so it can't confirm to visitors. */
export function canAutoReply(env: ContactEnv): boolean {
  if (!env.CONTACT_FROM_EMAIL || /^(off|false|0|no)$/i.test(env.CONTACT_AUTOREPLY ?? "")) return false;
  return !senderAddress(env.CONTACT_FROM_EMAIL).endsWith("@resend.dev");
}

/** First word of the visitor's name, capped, for a greeting. */
const firstName = (name: string) => name.split(" ")[0].slice(0, 30);

function layout(preheader: string, eyebrow: string, inner: string, footer: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${escapeHtml(eyebrow)}</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.card};border:1px solid ${C.line};border-top:4px solid ${C.amber};border-radius:6px;">
<tr><td style="padding:28px 32px 8px;font-family:${FONT};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.amber};">${escapeHtml(eyebrow)}</td></tr>
${inner}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:16px 32px;font-family:${FONT};font-size:11px;line-height:1.6;color:${C.faint};text-align:center;">${footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const paragraph = (html: string, extra = "") =>
  `<tr><td style="padding:0 32px 16px;font-family:${FONT};font-size:14px;line-height:1.7;color:${C.ink};${extra}">${html}</td></tr>`;

const multiline = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");

function button(href: string, label: string): string {
  return `<tr><td style="padding:8px 32px 28px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="background:${C.amber};border-radius:4px;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:13px;font-weight:bold;letter-spacing:1px;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a></td>
</tr></table></td></tr>`;
}

const subjectFor = (r: CleanResponse) => `Portfolio response from ${r.name}${r.organisation ? ` (${r.organisation})` : ""}`;

/** The notification the site owner receives. */
export function ownerEmail(r: CleanResponse, site: string): { subject: string; text: string; html: string } {
  const subject = subjectFor(r);
  const text = [
    "New response from the portfolio site.",
    "",
    `Name:         ${r.name}`,
    `Email:        ${r.email}`,
    `Organisation: ${r.organisation || "-"}`,
    `Role:         ${r.role || "-"}`,
    "",
    "Message:",
    r.message,
    "",
    "They agreed to be contacted back at the email above. Reply to this email to answer them.",
  ].join("\n");

  const row = (label: string, value: string) =>
    `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.soft};width:130px;vertical-align:top;">${label}</td>` +
    `<td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:14px;color:${C.ink};vertical-align:top;">${value}</td></tr>`;
  const details =
    `<tr><td style="padding:0 32px 20px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">` +
    row("Name", escapeHtml(r.name)) +
    row("Email", `<a href="mailto:${escapeHtml(r.email)}" style="color:${C.amber};text-decoration:none;">${escapeHtml(r.email)}</a>`) +
    row("Organisation", escapeHtml(r.organisation || "—")) +
    row("Role", escapeHtml(r.role || "—")) +
    `</table></td></tr>`;
  const message =
    `<tr><td style="padding:0 32px 20px;"><div style="font-family:${FONT};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.soft};padding-bottom:8px;">Message</div>` +
    `<div style="background:${C.paper};border-left:3px solid ${C.amber};padding:14px 16px;font-family:${FONT};font-size:14px;line-height:1.7;color:${C.ink};">${multiline(r.message)}</div></td></tr>`;
  const replyHref = `mailto:${r.email}?subject=${encodeURIComponent(`Re: ${subject}`)}`;

  const html = layout(
    `${r.name}${r.organisation ? ` from ${r.organisation}` : ""}: ${r.message.slice(0, 90)}`,
    "New response",
    paragraph(`<span style="font-size:20px;font-weight:bold;">${escapeHtml(r.name)}</span><br><span style="color:${C.soft};">${escapeHtml([r.role, r.organisation].filter(Boolean).join(" · ") || "left a response on your portfolio")}</span>`, "padding-top:4px;") +
      details +
      message +
      button(replyHref, `REPLY TO ${firstName(r.name).toUpperCase()}`),
    `They agreed to be contacted back. Replying to this email answers them directly.<br>Sent from the contact form on <a href="${escapeHtml(site)}" style="color:${C.faint};">${escapeHtml(site.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a>`,
  );
  return { subject, text, html };
}

/**
 * The confirmation a visitor receives. Its wording is fixed apart from their
 * first name, so the form can't be used to send arbitrary text to someone else.
 */
export function visitorEmail(r: CleanResponse, owner: string, site: string): { subject: string; text: string; html: string } {
  const hi = firstName(r.name);
  const sign = owner || "Thanks again";
  const siteLabel = site.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const subject = owner ? `Thanks for reaching out, ${hi}. ${owner} will be in touch` : `Thanks for reaching out, ${hi}`;
  const text = [
    `Hi ${hi},`,
    "",
    "Thanks for getting in touch through my portfolio. Your message has reached me, and I read every one personally.",
    "",
    "I usually reply within two working days, to this email address.",
    "",
    `In the meantime, you can see my work at ${site}`,
    "",
    owner ? `Best,\n${owner}` : "Best regards",
    "",
    "--",
    `You're receiving this because this address was entered on the contact form at ${siteLabel}. If that wasn't you, you can ignore this email.`,
  ].join("\n");

  const html = layout(
    "Your message has reached me. I usually reply within two working days.",
    "Message received",
    paragraph(`<span style="font-size:20px;font-weight:bold;">Hi ${escapeHtml(hi)},</span>`, "padding-top:4px;") +
      paragraph("Thanks for getting in touch through my portfolio. Your message has reached me, and I read every one personally.") +
      paragraph(`I usually reply within <strong>two working days</strong>, to this email address.`) +
      button(site, "SEE MY WORK") +
      paragraph(owner ? `Best,<br><strong>${escapeHtml(sign)}</strong>` : "Best regards", "padding-bottom:28px;"),
    `You're receiving this because this address was entered on the contact form at <a href="${escapeHtml(site)}" style="color:${C.faint};">${escapeHtml(siteLabel)}</a>. If that wasn't you, you can ignore this email.`,
  );
  return { subject, text, html };
}

/** The request handler, with its environment and side effects passed in so it can be tested. */
export async function handleContact(request: Request, env: ContactEnv, deps: ContactDeps): Promise<Response> {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }

  const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  const origin = request.headers.get("origin");
  if (allowed.length && (!origin || !allowed.includes(origin))) {
    return json(403, { ok: false, error: "This form only accepts responses from the portfolio site." });
  }

  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return json(415, { ok: false, error: "Please send the form as JSON." });
  }

  const raw = await request.text();
  if (raw.length > LIMITS.body) return json(413, { ok: false, error: "That message is too long." });

  let input: Partial<ResponseInput>;
  try {
    input = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "The form data couldn't be read." });
  }
  if (!input || typeof input !== "object") return json(400, { ok: false, error: "The form data couldn't be read." });

  // Bots: accept quietly so they learn nothing, but send nothing.
  const bot = (typeof input.website === "string" && input.website.trim() !== "") ||
    (typeof input.elapsedMs === "number" && input.elapsedMs < MIN_FILL_MS);
  if (bot) return json(200, { ok: true });

  if (rateLimited(clientId(request), deps.now())) {
    return json(429, { ok: false, error: "Too many responses from your connection. Please try again later." });
  }

  const checked = validateResponse(input);
  if (!checked.ok) return json(400, { ok: false, error: "Please fix the highlighted fields.", fields: checked.errors });

  const production = env.VERCEL_ENV === "production" || env.NODE_ENV === "production";
  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL || !env.CONTACT_FROM_EMAIL) {
    if (production) {
      deps.log("contact: RESEND_API_KEY, CONTACT_TO_EMAIL or CONTACT_FROM_EMAIL is not set");
      return json(500, { ok: false, error: "The form isn't set up yet. Please reach out on LinkedIn instead." });
    }
    deps.log(`contact (dry run, nothing sent): ${checked.value.name} <${checked.value.email}>`);
    return json(200, { ok: true, dryRun: true });
  }

  // Never taken from the Origin header: a forged one would put the sender's
  // link into the confirmation email.
  const site = env.SITE_URL || allowed[0] || new URL(request.url).origin;
  const send = (payload: Record<string, unknown>) =>
    deps.fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.CONTACT_FROM_EMAIL, ...payload }),
    });

  try {
    const res = await send({ to: [env.CONTACT_TO_EMAIL], reply_to: checked.value.email, ...ownerEmail(checked.value, site) });
    if (!res.ok) {
      deps.log(`contact: email provider returned HTTP ${res.status}`);
      return json(502, { ok: false, error: "Your response couldn't be delivered right now. Please try again in a little while." });
    }
  } catch {
    deps.log("contact: email provider unreachable");
    return json(502, { ok: false, error: "Your response couldn't be delivered right now. Please try again in a little while." });
  }

  // Best effort: the response already reached the owner, so a failed
  // confirmation is logged, not reported to the visitor.
  if (canAutoReply(env)) {
    try {
      const res = await send({
        to: [checked.value.email],
        ...visitorEmail(checked.value, senderName(env.CONTACT_FROM_EMAIL), site),
        headers: { "Auto-Submitted": "auto-replied" },
      });
      if (!res.ok) deps.log(`contact: confirmation email returned HTTP ${res.status}`);
    } catch {
      deps.log("contact: confirmation email provider unreachable");
    }
  }

  return json(200, { ok: true });
}

// Read through globalThis so the browser bundle, which imports the rules above,
// doesn't need Node's types or a `process` global.
const processEnv = () => (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

/** Vercel Function entry point (Web-standard Request/Response). */
export function POST(request: Request): Promise<Response> {
  return handleContact(request, processEnv(), { fetch, now: Date.now, log: (m) => console.error(m) });
}

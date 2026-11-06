import { Resend } from "resend";

const CHALETS = ["Chalet A", "Chalet B", "Chalet C"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{2}\/\d{2}\/\d{4}$/;

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const b = (body ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
  const name = str("name");
  const email = str("email");
  const phone = str("phone");
  const chalet = str("chalet");
  const date = str("date");
  const guests = str("guests");
  const nights = str("nights");
  const message = str("message");

  if (!name || !email || !chalet || !date) {
    return Response.json(
      { ok: false, error: "Please fill in your name, email, chalet and arrival date." },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!CHALETS.includes(chalet)) {
    return Response.json({ ok: false, error: "Please select a chalet." }, { status: 400 });
  }
  if (!DATE_RE.test(date)) {
    return Response.json({ ok: false, error: "Please select your arrival date." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ENQUIRE_FROM || "Monterra Enquiries <enquire@staymonterra.com>";
  const to = process.env.ENQUIRE_TO || "staymonterra@gmail.com";
  if (!apiKey) {
    console.error("enquire: RESEND_API_KEY is not configured");
    return Response.json({ ok: false, error: "Sending is not configured yet." }, { status: 500 });
  }

  const resend = new Resend(apiKey);
  const subject = `New Enquiry — ${chalet} — ${date} — ${name}`;
  const allRows: Array<[string, string]> = [
    ["Name", name],
    ["Email", email],
    ["Phone", phone],
    ["Chalet", chalet],
    ["Arrival date", date],
    ["Guests", guests],
    ["Nights", nights],
    ["Message", message],
  ];
  const rows = allRows.filter(([, v]) => v);
  const html =
    `<h2>New website enquiry</h2><table cellpadding="6" cellspacing="0">` +
    rows.map(([k, v]) => `<tr><th align="left">${esc(k)}</th><td>${esc(v).replaceAll("\n", "<br>")}</td></tr>`).join("") +
    `</table><p>Reply to this email to respond to ${esc(email)}.</p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  const { error } = await resend.emails.send({ from, to, subject, html, text, replyTo: email });
  if (error) {
    console.error("enquire send failed", error);
    return Response.json({ ok: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
  return Response.json({ ok: true });
}

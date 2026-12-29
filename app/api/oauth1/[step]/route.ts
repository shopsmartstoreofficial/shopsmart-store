import { db } from "@/lib/db";
import { oauthParams, verifySignature, rand, safeEq } from "@/lib/oauth";
type Ctx = { params: Promise<{ step: string }> };
const form = (o: Record<string, string>) => new Response(new URLSearchParams(o).toString(), { headers: { "content-type": "application/x-www-form-urlencoded" } });
const html = (b: string) => new Response(`<meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;padding:2rem">${b}`, { headers: { "content-type": "text/html" } });
const deny = () => new Response("Unauthorized", { status: 401 });

export async function GET(req: Request, { params }: Ctx) {
  if ((await params).step !== "authorize") return POST(req, { params });
  return html(`<h1>Authorize TeemDrop</h1><p>Only approve a request you started yourself.</p><form method="post"><input type="password" name="password" placeholder="Admin password"><button>Authorize</button></form>`);
}

export async function POST(req: Request, { params }: Ctx) {
  const { step } = await params;
  const p = await oauthParams(req);
  if (step === "request") {
    if (!(await verifySignature(req, ""))) return deny();
    const t = await db.oAuthToken.create({ data: { token: rand(), secret: rand(), callback: p.get("oauth_callback") } });
    return form({ oauth_token: t.token, oauth_token_secret: t.secret, oauth_callback_confirmed: "true" });
  }
  if (step === "authorize") {
    const body = await req.formData();
    if (!safeEq(String(body.get("password")), process.env.ADMIN_PASSWORD)) return deny();
    const token = new URL(req.url).searchParams.get("oauth_token") || "";
    const verifier = rand().slice(0, 12);
    const t = await db.oAuthToken.update({ where: { token }, data: { verifier } });
    if (t.callback?.startsWith("https://")) {
      const u = new URL(t.callback);
      u.searchParams.set("oauth_token", token); u.searchParams.set("oauth_verifier", verifier);
      return Response.redirect(u, 303);
    }
    return html(`<p>Verification code: <b>${verifier}</b></p>`);
  }
  const t = await db.oAuthToken.findFirst({ where: { token: p.get("oauth_token") || "", access: false } });
  if (!t?.verifier || p.get("oauth_verifier") !== t.verifier || !(await verifySignature(req, t.secret))) return deny();
  const a = await db.oAuthToken.create({ data: { token: rand(), secret: rand(), access: true } });
  await db.oAuthToken.delete({ where: { token: t.token } });
  return form({ oauth_token: a.token, oauth_token_secret: a.secret });
}

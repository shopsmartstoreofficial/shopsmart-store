import crypto from "crypto";
import { db } from "./db";
export const rand = () => crypto.randomBytes(24).toString("hex");
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
export const safeEq = (a = "", b = "") => !!b && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function oauthParams(req: Request) {
  const url = new URL(req.url);
  const pairs: [string, string][] = [...url.searchParams];
  const h = req.headers.get("authorization") || "";
  if (h.startsWith("OAuth "))
    for (const m of h.slice(6).matchAll(/(\w+)="([^"]*)"/g))
      if (m[1] !== "realm") pairs.push([m[1], decodeURIComponent(m[2])]);
  if (req.headers.get("content-type")?.includes("x-www-form-urlencoded"))
    pairs.push(...new URLSearchParams(await req.clone().text()));
  return { url, pairs, get: (k: string) => pairs.find(p => p[0] === k)?.[1] };
}

/** OAuth 1.0a signature check. tokenSecret is "" for the request-token step. */
export async function verifySignature(req: Request, tokenSecret: string) {
  const { url, pairs, get } = await oauthParams(req);
  if (!safeEq(get("oauth_consumer_key"), process.env.WC_KEY)) return false;
  if (Math.abs(Date.now() / 1000 - Number(get("oauth_timestamp"))) > 600) return false;
  const params = pairs.filter(p => p[0] !== "oauth_signature")
    .map(([k, v]) => [enc(k), enc(v)])
    .sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1))
    .map(p => p.join("=")).join("&");
  const algo = get("oauth_signature_method") === "HMAC-SHA256" ? "sha256" : "sha1";
  // the caller signs its public path, which may differ from the rewritten one
  const paths = [url.pathname, url.pathname.replace(/^\/api\/wc/, "/wp-json/wc").replace(/^\/api\/oauth1/, "/oauth1")];
  const ok = paths.some(p => {
    const base = [req.method, enc(process.env.APP_URL!.replace(/\/$/, "") + p), enc(params)].join("&");
    const sig = crypto.createHmac(algo, `${enc(process.env.WC_SECRET!)}&${enc(tokenSecret)}`).update(base).digest("base64");
    return safeEq(get("oauth_signature"), sig);
  });
  if (!ok) return false;
  try { await db.nonce.create({ data: { value: `${get("oauth_timestamp")}:${get("oauth_nonce")}` } }); } catch { return false; }
  return true;
}

export async function authorized(req: Request) {
  const h = req.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) {
    const [k, s] = Buffer.from(h.slice(6), "base64").toString().split(":");
    return safeEq(k, process.env.WC_KEY) && safeEq(s, process.env.WC_SECRET);
  }
  const token = (await oauthParams(req)).get("oauth_token");
  if (!token) return false;
  const t = await db.oAuthToken.findFirst({ where: { token, access: true } });
  return !!t && verifySignature(req, t.secret);
}

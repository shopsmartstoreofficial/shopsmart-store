import { db } from "@/lib/db";
import { safeEq } from "@/lib/oauth";
import { markPaid } from "@/lib/orders";
export async function POST(req: Request) {
  if (!safeEq(req.headers.get("verif-hash") || "", process.env.FLW_WEBHOOK_HASH)) return new Response("no", { status: 401 });
  const { data } = await req.json();
  // never trust the webhook body: re-verify with Flutterwave
  const v = await fetch(`https://api.flutterwave.com/v3/transactions/${Number(data?.id)}/verify`, { headers: { authorization: `Bearer ${process.env.FLW_SECRET_KEY}` } }).then(r => r.json());
  const t = v.data;
  const id = Number(String(t?.tx_ref).replace("SS-", ""));
  const o = id ? await db.order.findUnique({ where: { id } }) : null;
  if (o && t.status === "successful" && t.currency === "USD" && Math.round(t.amount * 100) >= o.totalCents) await markPaid(o.id);
  return new Response("ok");
}

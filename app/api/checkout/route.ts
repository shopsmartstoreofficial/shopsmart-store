import { db } from "@/lib/db";
export async function POST(req: Request) {
  const f = Object.fromEntries(await req.formData()) as Record<string, string>;
  const [pid, vid] = String(f.item).split(":").map(Number);
  const p = await db.product.findUnique({ where: { id: pid }, include: { variants: true } });
  const v = p?.variants.find(x => x.id === vid);
  const unit = v?.priceCents || p?.priceCents || 0;
  const quantity = Math.min(Math.max(Math.floor(Number(f.quantity)) || 1, 1), 20);
  if (!p || !p.costCents || unit <= p.costCents) return new Response("Product unavailable", { status: 400 });
  const o = await db.order.create({ data: { email: f.email, productId: p.id, variantId: v?.id, sku: v?.sku ?? p.sku, name: p.name, quantity, totalCents: unit * quantity, refCode: f.ref || null,
    shipping: { first_name: f.first_name, last_name: f.last_name, address_1: f.address, city: f.city, postcode: f.postcode, country: f.country, phone: f.phone } } });
  const r = await fetch("https://api.flutterwave.com/v3/payments", { method: "POST",
    headers: { authorization: `Bearer ${process.env.FLW_SECRET_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ tx_ref: `SS-${o.id}`, amount: o.totalCents / 100, currency: "USD", redirect_url: `${process.env.APP_URL}/support?paid=1`, customer: { email: o.email } }) }).then(x => x.json());
  return r.data?.link ? Response.redirect(r.data.link, 303) : new Response("Payment could not start", { status: 502 });
}

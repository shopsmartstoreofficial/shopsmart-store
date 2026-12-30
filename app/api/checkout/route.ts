import { db } from "@/lib/db";

export async function POST(req: Request) {
  const f = Object.fromEntries(await req.formData()) as Record<string, string>;
  const [pid, vid] = String(f.item).split(":").map(Number);
  const p = await db.product.findUnique({ where: { id: pid }, include: { variants: true } });
  const v = p?.variants.find((x) => x.id === vid);
  const unit = v?.priceCents || p?.priceCents || 0;
  const quantity = Math.min(Math.max(Math.floor(Number(f.quantity)) || 1, 1), 20);
  if (!p || !p.costCents || unit <= p.costCents) {
    return new Response("Product unavailable", { status: 400 });
  }

  const o = await db.order.create({
    data: {
      email: f.email,
      productId: p.id,
      variantId: v?.id,
      sku: v?.sku ?? p.sku,
      name: p.name,
      quantity,
      totalCents: unit * quantity,
      refCode: f.ref || null,
      shipping: {
        first_name: f.first_name,
        last_name: f.last_name,
        address_1: f.address,
        city: f.city,
        postcode: f.postcode,
        country: f.country,
        phone: f.phone,
        payment_method: f.payment_method || "eft",
      },
    },
  });

  const base = (process.env.APP_URL || "https://netlify.app").replace(/\/$/, "");
  const params = new URLSearchParams({
    order: String(o.id),
    email: o.email,
    method: f.payment_method || "eft",
    new: "1",
  });

  return Response.redirect(`${base}/support?${params.toString()}`, 303);
}

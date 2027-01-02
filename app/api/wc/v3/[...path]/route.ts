import { db } from "@/lib/db";
import { authorized } from "@/lib/oauth";
import { creditReseller } from "@/lib/orders";
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path: string[] }> };
const money = (c: number) => (c / 100).toFixed(2);
const fail = (status: number, code: string) => Response.json({ code, message: code, data: { status } }, { status });

const productOut = (p: any) => ({ id: p.id, name: p.name, sku: p.sku, description: p.description, images: p.images, type: p.variants?.length ? "variable" : "simple", status: "publish", regular_price: money(p.priceCents), price: money(p.priceCents), variations: p.variants?.map((v: any) => v.id) ?? [] });
const variantOut = (v: any) => ({ id: v.id, sku: v.sku, attributes: v.attributes, regular_price: money(v.priceCents), price: money(v.priceCents) });
const orderOut = (o: any) => ({ id: o.id, number: String(o.id), status: o.status, currency: "USD", total: money(o.totalCents), date_created: o.createdAt, billing: { ...o.shipping, email: o.email }, shipping: o.shipping,
  line_items: [{ id: o.id, product_id: o.productId, variation_id: o.variantId ?? 0, sku: o.sku, name: o.name, quantity: o.quantity, total: money(o.totalCents) }],
  meta_data: o.tracking ? [{ key: "_tracking_number", value: o.tracking }] : [] });

function fields(b: any) {
  const d: any = {};
  for (const k of ["name", "sku", "description", "images"]) if (b[k] !== undefined) d[k] = b[k];
  if (b.regular_price !== undefined) d.priceCents = Math.round(Number(b.regular_price) * 100) || 0;
  return d;
}
const saveProduct = async (b: any, id?: number) => productOut(id
  ? await db.product.update({ where: { id }, data: fields(b), include: { variants: true } })
  : await db.product.create({ data: { name: "Untitled", ...fields(b) }, include: { variants: true } }));

async function handle(req: Request, { params }: Ctx) {
  if (!(await authorized(req))) return fail(401, "woocommerce_rest_authentication_error");
  const [res, a, sub, subId] = (await params).path;
  const id = Number(a) || undefined;
  const q = new URL(req.url).searchParams;
  const take = Math.min(Number(q.get("per_page")) || 10, 100);
  const skip = (Math.max(Number(q.get("page")) || 1, 1) - 1) * take;
  const write = req.method === "POST" || req.method === "PUT";
  const b: any = write ? await req.json().catch(() => ({})) : {};

  if (res === "system_status") return Response.json({
    environment: { site_url: process.env.APP_URL, home_url: process.env.APP_URL, version: "9.0.0", wp_version: "6.6" },
    settings: { currency: "USD", currency_symbol: "$", currency_position: "left", thousand_separator: ",", decimal_separator: ".", number_of_decimals: 2 },
    active_plugins: []
  });

  if (res === "data") {
    const usd = { code: "USD", name: "United States (US) dollar", symbol: "$" };
    if (a === "currencies" && sub === "current") return Response.json(usd);
    if (a === "currencies") return Response.json([usd]);
    return Response.json([]);
  }

  if (res === "settings") {
    const currencySetting = {
      id: "woocommerce_currency",
      label: "Currency",
      value: "USD",
      default: "USD",
      type: "select",
      options: { USD: "United States (US) dollar ($)" },
    };
    const posSetting = {
      id: "woocommerce_currency_pos",
      label: "Currency position",
      value: "left",
      default: "left",
      type: "select",
      options: { left: "Left ($99.99)" },
    };
    if (sub === "woocommerce_currency") return Response.json(currencySetting);
    if (sub === "woocommerce_currency_pos") return Response.json(posSetting);
    return Response.json([currencySetting, posSetting]);
  }

  if (res === "products") {
    if (a === "categories") {
      const cats = [
        { id: 1, name: "General", slug: "general", parent: 0, count: 0 },
        { id: 2, name: "Electronics & Gadgets", slug: "electronics", parent: 0, count: 0 },
        { id: 3, name: "Home & Appliances", slug: "home-appliances", parent: 0, count: 0 },
        { id: 4, name: "Fashion & Accessories", slug: "fashion", parent: 0, count: 0 },
      ];
      if (write) return Response.json({ id: 5, name: b.name || "New Category", slug: "new-category", parent: 0, count: 0 }, { status: 201 });
      return Response.json(cats);
    }
    if (a === "tags") {
      if (write) return Response.json({ id: 1, name: b.name || "tag", slug: "tag", count: 0 }, { status: 201 });
      return Response.json([]);
    }
    if (a === "batch") return Response.json({
      create: await Promise.all((b.create ?? []).map((x: any) => saveProduct(x))),
      update: await Promise.all((b.update ?? []).map((x: any) => saveProduct(x, Number(x.id)))) });
    if (sub === "variations") {
      const save = async (x: any, vid?: number) => {
        const d: any = { sku: x.sku, attributes: x.attributes, priceCents: x.regular_price === undefined ? undefined : Math.round(Number(x.regular_price) * 100) };
        return variantOut(vid ? await db.variant.update({ where: { id: vid, productId: id }, data: d }) : await db.variant.create({ data: { ...d, productId: id! } }));
      };
      if (subId === "batch") return Response.json({ create: await Promise.all((b.create ?? []).map((x: any) => save(x))), update: await Promise.all((b.update ?? []).map((x: any) => save(x, Number(x.id)))) });
      if (write) return Response.json(await save(b, Number(subId) || undefined));
      return Response.json((await db.variant.findMany({ where: { productId: id }, skip, take })).map(variantOut));
    }
    if (write) return Response.json(await saveProduct(b, id), { status: id ? 200 : 201 });
    if (id) { const p = await db.product.findUnique({ where: { id }, include: { variants: true } }); return p ? Response.json(productOut(p)) : fail(404, "not_found"); }
    return Response.json((await db.product.findMany({ skip, take, include: { variants: true }, orderBy: { id: "desc" } })).map(productOut));
  }

  if (res === "orders") {
    if (write && !id) return fail(403, "orders_created_at_checkout");
    if (write) {
      const found = await db.order.findFirst({ where: { id, status: { not: "pending" } } });
      if (!found) return fail(404, "not_found");
      const tracking = b.meta_data?.find((m: any) => /tracking/i.test(m.key))?.value ?? b.tracking_number ?? b.note?.match(/tracking\D*([A-Z0-9]{8,})/i)?.[1];
      const o = await db.order.update({ where: { id }, data: { status: sub === "notes" ? undefined : b.status, tracking: tracking ? String(tracking) : undefined } });
      if (o.status === "completed") await creditReseller(o.id);
      return Response.json(sub === "notes" ? { id: o.id, note: b.note } : orderOut(o));
    }
    if (id) { const o = await db.order.findFirst({ where: { id, status: { not: "pending" } } }); return o ? Response.json(orderOut(o)) : fail(404, "not_found"); }
    const status = q.get("status");
    const list = await db.order.findMany({ where: { status: status && status !== "any" ? { equals: status, not: "pending" } : { not: "pending" } }, skip, take, orderBy: { id: "desc" } });
    return Response.json(list.map(orderOut));
  }
  return fail(404, "rest_no_route");
}
export { handle as GET, handle as POST, handle as PUT };

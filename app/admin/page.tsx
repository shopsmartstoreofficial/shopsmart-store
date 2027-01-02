import { db } from "@/lib/db";
import { markPaid } from "@/lib/orders";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
export const dynamic = "force-dynamic";

async function guard() {
  if ((await headers()).get("authorization") !== "Basic " + btoa(`admin:${process.env.ADMIN_PASSWORD}`)) {
    throw new Error("Unauthorized");
  }
}

async function addProduct(f: FormData) {
  "use server";
  await guard();
  const name = String(f.get("name") || "").trim();
  const sku = String(f.get("sku") || "").trim() || `SS-${Date.now()}`;
  const image = String(f.get("image") || "").trim();
  const cost = Math.round(Number(f.get("cost")) * 100);
  if (!name || !cost) return;
  await db.product.create({
    data: {
      name,
      sku,
      images: image ? [{ src: image }] : [],
      costCents: cost,
      priceCents: Math.round(cost * (1 + Number(process.env.MARKUP_PCT || 60) / 100)),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
}

async function setCost(f: FormData) {
  "use server";
  await guard();
  const cost = Math.round(Number(f.get("cost")) * 100);
  await db.product.update({
    where: { id: Number(f.get("id")) },
    data: {
      costCents: cost,
      priceCents: Math.round(cost * (1 + Number(process.env.MARKUP_PCT || 60) / 100)),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
}

async function confirmPayment(f: FormData) {
  "use server";
  await guard();
  await markPaid(Number(f.get("id")));
  revalidatePath("/admin");
}

async function reply(f: FormData) {
  "use server";
  await guard();
  await db.supplierTicket.update({
    where: { id: String(f.get("id")) },
    data: { reply: String(f.get("reply")) },
  });
  revalidatePath("/admin");
}

export default async function Admin() {
  const [products, pendingOrders, tickets] = await Promise.all([
    db.product.findMany({ orderBy: { id: "desc" }, take: 50 }),
    db.order.findMany({ where: { status: "pending" }, orderBy: { id: "desc" }, take: 30 }),
    db.supplierTicket.findMany({ where: { reply: null }, take: 20 }),
  ]);

  return (
    <main className="space-y-6">
      <section className="space-y-2 border p-3">
        <h1 className="font-bold">Add New Product</h1>
        <form action={addProduct} className="space-y-2">
          <input name="name" required placeholder="Product title" />
          <input name="sku" placeholder="TeemDrop SKU (optional)" />
          <input name="image" type="url" placeholder="Product image URL (https://...)" />
          <input name="cost" type="number" step="0.01" min="0.01" required placeholder="Wholesale cost (US$)" />
          <button>Add &amp; Publish Product</button>
        </form>
      </section>

      <section className="space-y-2">
        <h1 className="font-bold">Pending Orders (Confirm EFT / Mobile Money)</h1>
        {!pendingOrders.length && <p className="text-sm text-slate-600">No pending orders.</p>}
        {pendingOrders.map((o) => (
          <form key={o.id} action={confirmPayment} className="flex gap-2 items-center border p-2 text-sm">
            <span className="flex-1">
              <strong>SS-{o.id}</strong> · {o.name} (x{o.quantity}) ·{" "}
              <strong>US${(o.totalCents / 100).toFixed(2)}</strong> · {o.email}
            </span>
            <input type="hidden" name="id" value={o.id} />
            <button>Confirm Payment</button>
          </form>
        ))}
      </section>

      <section className="space-y-3">
        <h1 className="font-bold">Product costs (US$)</h1>
        {products.map((p) => (
          <form key={p.id} action={setCost} className="flex gap-2 items-center">
            <span className="flex-1">
              {p.name} (sells {(p.priceCents / 100).toFixed(2)})
            </span>
            <input type="hidden" name="id" value={p.id} />
            <input
              name="cost"
              type="number"
              step="0.01"
              min="0.01"
              defaultValue={p.costCents / 100 || ""}
              className="!w-28"
            />
            <button>Save cost</button>
          </form>
        ))}
      </section>

      <section className="space-y-3">
        <h1 className="font-bold">Open questions</h1>
        {tickets.map((t) => (
          <form key={t.id} action={reply} className="space-y-1">
            <p>
              {t.email}: {t.message}
            </p>
            <input type="hidden" name="id" value={t.id} />
            <textarea name="reply" required />
            <button>Send reply</button>
          </form>
        ))}
      </section>
    </main>
  );
}

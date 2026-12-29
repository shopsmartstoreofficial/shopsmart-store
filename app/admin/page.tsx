import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
export const dynamic = "force-dynamic";
async function guard() {
  if ((await headers()).get("authorization") !== "Basic " + btoa(`admin:${process.env.ADMIN_PASSWORD}`)) throw new Error("Unauthorized");
}
async function setCost(f: FormData) {
  "use server"; await guard();
  const cost = Math.round(Number(f.get("cost")) * 100);
  await db.product.update({ where: { id: Number(f.get("id")) }, data: { costCents: cost, priceCents: Math.round(cost * (1 + Number(process.env.MARKUP_PCT || 60) / 100)) } });
  revalidatePath("/admin");
}
async function reply(f: FormData) {
  "use server"; await guard();
  await db.supplierTicket.update({ where: { id: String(f.get("id")) }, data: { reply: String(f.get("reply")) } });
  revalidatePath("/admin");
}
export default async function Admin() {
  const [products, tickets] = await Promise.all([db.product.findMany({ orderBy: { id: "desc" }, take: 50 }), db.supplierTicket.findMany({ where: { reply: null }, take: 20 })]);
  return <main className="space-y-3"><h1 className="font-bold">Product costs (US$)</h1>
    {products.map(p => <form key={p.id} action={setCost} className="flex gap-2 items-center"><span className="flex-1">{p.name} (sells {(p.priceCents / 100).toFixed(2)})</span><input type="hidden" name="id" value={p.id} /><input name="cost" type="number" step="0.01" min="0.01" defaultValue={p.costCents / 100 || ""} className="!w-28" /><button>Save cost</button></form>)}
    <h1 className="font-bold pt-4">Open questions</h1>
    {tickets.map(t => <form key={t.id} action={reply} className="space-y-1"><p>{t.email}: {t.message}</p><input type="hidden" name="id" value={t.id} /><textarea name="reply" required /><button>Send reply</button></form>)}
  </main>;
}

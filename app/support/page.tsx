import { db } from "@/lib/db";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
async function ask(f: FormData) {
  "use server";
  const email = String(f.get("email")), message = String(f.get("message")).slice(0, 2000);
  const t = await db.supplierTicket.create({ data: { email, message } });
  if (process.env.RELAY_WEBHOOK_URL) await fetch(process.env.RELAY_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ticket: t.id, message }) }).catch(() => {});
  redirect(`/support?t=${t.id}`);
}
export default async function Support({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams;
  const t = q.t ? await db.supplierTicket.findUnique({ where: { id: q.t } }) : null;
  const o = q.order && q.email ? await db.order.findFirst({ where: { id: Number(q.order) || 0, email: q.email } }) : null;
  return <main className="space-y-6">
    {q.paid && <p>Thank you. Your order appears here once payment is confirmed.</p>}
    <form className="space-y-2"><h2 className="font-bold">Track an order</h2><input name="order" placeholder="Order number" /><input name="email" type="email" placeholder="Email" /><button>Track order</button></form>
    {o && <p>Status: {o.status}. Tracking: {o.tracking ?? "not issued yet"}</p>}
    {t ? <div><p>Bookmark this page to see the reply.</p><p>You asked: {t.message}</p><p>{t.reply ?? "No reply yet."}</p></div>
      : <form action={ask} className="space-y-2"><h2 className="font-bold">Ask about a product or custom sourcing</h2><input name="email" type="email" required placeholder="Email" /><textarea name="message" required /><button>Send question</button></form>}
  </main>;
}

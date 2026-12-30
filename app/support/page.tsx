import { db } from "@/lib/db";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

async function ask(f: FormData) {
  "use server";
  const email = String(f.get("email")),
    message = String(f.get("message")).slice(0, 2000);
  const t = await db.supplierTicket.create({ data: { email, message } });
  if (process.env.RELAY_WEBHOOK_URL) {
    await fetch(process.env.RELAY_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticket: t.id, message }),
    }).catch(() => {});
  }
  redirect(`/support?t=${t.id}`);
}

const METHODS: Record<string, string> = {
  slb: "Standard Lesotho Bank — Account Name: WAYBRIDGE ENTERPRISES | Account No: [Add SLB Account No]",
  fnb: "FNB Lesotho — Account Name: WAYBRIDGE ENTERPRISES | Account No: [Add FNB Account No]",
  postbank: "Lesotho PostBank — Account Name: WAYBRIDGE ENTERPRISES | Account No: [Add PostBank Account No]",
  mpesa: "Vodacom M-Pesa — Merchant / Number: [Add M-Pesa Number] (WAYBRIDGE ENTERPRISES)",
  ecocash: "Econet EcoCash — Merchant / Number: [Add EcoCash Number] (WAYBRIDGE ENTERPRISES)",
};

export default async function Support({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const q = await searchParams;
  const t = q.t ? await db.supplierTicket.findUnique({ where: { id: q.t } }) : null;
  const o =
    q.order && q.email
      ? await db.order.findFirst({ where: { id: Number(q.order) || 0, email: q.email } })
      : null;

  return (
    <main className="space-y-6">
      {q.new && o && (
        <section className="border-2 border-emerald-800 bg-emerald-50 p-4 space-y-2 text-sm">
          <h1 className="text-lg font-bold">Order Received — Reference: SS-{o.id}</h1>
          <p>
            Amount Due: <strong>US${(o.totalCents / 100).toFixed(2)}</strong>
          </p>
          <p>
            <strong>Payment Method:</strong>{" "}
            {METHODS[q.method] || "Bank EFT / Mobile Money"}
          </p>
          <p>
            Please use <strong>SS-{o.id}</strong> as your payment reference. Once
            your payment clears, your order status below will update to{" "}
            <strong>processing</strong> and ship via TeemDrop.
          </p>
        </section>
      )}

      <form className="space-y-2">
        <h2 className="font-bold">Track an order</h2>
        <input name="order" defaultValue={q.order || ""} placeholder="Order number (e.g. 1)" />
        <input name="email" type="email" defaultValue={q.email || ""} placeholder="Email" />
        <button>Track order</button>
      </form>

      {o && (
        <p className="text-sm">
          <strong>Order #{o.id}:</strong> Status is <strong>{o.status}</strong>. Tracking:{" "}
          {o.tracking ?? "not issued yet"}
        </p>
      )}

      {t ? (
        <div>
          <p>Bookmark this page to see the reply.</p>
          <p>You asked: {t.message}</p>
          <p>{t.reply ?? "No reply yet."}</p>
        </div>
      ) : (
        <form action={ask} className="space-y-2">
          <h2 className="font-bold">Ask about a product, payment proof, or custom sourcing</h2>
          <input name="email" type="email" required placeholder="Email" />
          <textarea name="message" required placeholder="Include your Order Reference (e.g. SS-1) if sending payment details" />
          <button>Send message</button>
        </form>
      )}
    </main>
  );
}

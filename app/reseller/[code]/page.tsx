import { db } from "@/lib/db";
export default async function Reseller({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = await db.resellerSubscription.findUnique({ where: { refCode: code }, include: { user: { include: { wallet: true } } } });
  if (!s) return <p>No reseller with this code.</p>;
  return <main><h1 className="font-bold">{s.tier} reseller</h1><p>Referral link: {process.env.APP_URL}/?ref={s.refCode}</p><p>Wallet: US${((s.user.wallet?.balanceCents ?? 0) / 100).toFixed(2)}</p></main>;
}

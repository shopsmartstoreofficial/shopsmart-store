import { db } from "./db";

/** Called once a payment is verified. Safe to call repeatedly. */
export async function markPaid(orderId: number) {
  await db.$transaction(async tx => {
    const n = await tx.order.updateMany({ where: { id: orderId, status: "pending" }, data: { status: "processing" } });
    if (!n.count) return;
    const o = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    const p = await tx.product.findUniqueOrThrow({ where: { id: o.productId } });
    const sub = o.refCode ? await tx.resellerSubscription.findFirst({ where: { refCode: o.refCode, expiresAt: { gt: new Date() } } }) : null;
    const wholesale = p.costCents * o.quantity;
    const margin = Math.max(0, o.totalCents - wholesale);
    // commission is taken from the margin, so a reseller never goes negative
    const commission = sub ? Math.round(margin * Number(process.env.COMMISSION_PCT || 10) / 100) : margin;
    await tx.orderSplit.create({ data: { orderId, wholesaleCents: wholesale, commissionCents: commission, resellerCents: margin - commission, resellerUserId: sub?.userId } });
  });
}

/** Release reseller profit when the order is completed (delivered). */
export async function creditReseller(orderId: number) {
  await db.$transaction(async tx => {
    const s = await tx.orderSplit.findUnique({ where: { orderId } });
    if (!s?.resellerUserId) return;
    const n = await tx.orderSplit.updateMany({ where: { orderId, credited: false }, data: { credited: true } });
    if (n.count) await tx.resellerWallet.upsert({ where: { userId: s.resellerUserId },
      create: { userId: s.resellerUserId, balanceCents: s.resellerCents }, update: { balanceCents: { increment: s.resellerCents } } });
  });
}

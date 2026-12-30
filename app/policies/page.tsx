export const metadata = {
  title: "Terms & Conditions and Refund Policy — ShopSmart Store",
};

export default function Policies() {
  return (
    <main className="space-y-8 max-w-2xl text-sm leading-relaxed">
      <section className="space-y-3">
        <h1 className="text-xl font-bold">Terms &amp; Conditions</h1>
        <p>
          Welcome to <strong>ShopSmart Store</strong>, an online retail platform
          operated by <strong>WAYBRIDGE ENTERPRISES</strong> (Business
          Registration No. <strong>A2025/27195</strong>). By placing an order on
          this website, you agree to the terms outlined below.
        </p>
        <p>
          <strong>Orders &amp; Payments:</strong> All prices are displayed in US
          Dollars (US$). Orders are processed once full payment is confirmed via
          Bank Transfer (EFT), Mobile Money (M-Pesa / EcoCash), or supported
          online card checkout. Please include your exact Order Reference number
          when making a transfer so we can verify your payment promptly.
        </p>
        <p>
          <strong>Shipping &amp; Delivery:</strong> Orders are dispatched
          through our international and regional fulfillment partners once
          payment clears. Estimated delivery times vary by destination country
          and customs processing. Tracking numbers are issued on our{" "}
          <a href="/support" className="underline">
            Help &amp; Tracking
          </a>{" "}
          page as soon as your parcel ships.
        </p>
        <p>
          <strong>Privacy:</strong> Customer contact and shipping details are
          used strictly to fulfill and deliver your order and are never sold to
          third parties.
        </p>
      </section>

      <section id="refunds" className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-xl font-bold">Return &amp; Refund Policy</h2>
        <p>
          <strong>Damaged, Defective, or Wrong Items:</strong> If you receive
          an item that is damaged in transit, defective, or different from what
          you ordered, contact us within <strong>14 days</strong> of delivery
          via our{" "}
          <a href="/support" className="underline">
            Support Page
          </a>{" "}
          with your order number and clear photos of the issue. We will arrange a
          free replacement or a full refund.
        </p>
        <p>
          <strong>Order Cancellations:</strong> Orders may be cancelled for a
          full refund at any time before the item is dispatched by our
          fulfillment warehouse. Once shipped, standard return conditions apply.
        </p>
        <p>
          <strong>Refund Processing:</strong> Approved refunds are returned to
          your original payment method (bank account, mobile wallet, or card)
          within <strong>5–10 business days</strong>.
        </p>
      </section>
    </main>
  );
}

import "./globals.css";

export const metadata = {
  title: "ShopSmart Store",
  description: "Global online shopping with fast worldwide delivery.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="flex justify-between items-center border-b-4 border-emerald-800 pb-3 mb-6">
          <a href="/" className="text-2xl font-bold">
            ShopSmart Store
          </a>
          <nav className="flex gap-4 text-sm">
            <a href="/support" className="underline">
              Help &amp; Tracking
            </a>
            <a href="/policies" className="underline">
              Terms &amp; Refunds
            </a>
          </nav>
        </header>
        {children}
        <footer className="mt-10 border-t border-slate-200 pt-4 text-sm text-slate-600 space-y-1">
          <div>
            © {new Date().getFullYear()} ShopSmart Store. Operated by{" "}
            <strong>WAYBRIDGE ENTERPRISES</strong> (Reg. No. A2025/27195).
          </div>
          <div className="flex gap-4">
            <a href="/policies" className="underline">
              Terms &amp; Conditions
            </a>
            <a href="/policies#refunds" className="underline">
              Refund Policy
            </a>
            <a href="/support" className="underline">
              Contact &amp; Tracking
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}

import "./globals.css";
export const metadata = { title: "ShopSmart Store", description: "Built by TLjFx (Thatho), Lesotho" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><header className="flex justify-between border-b-4 border-emerald-800 pb-3 mb-6"><a href="/" className="text-2xl font-bold">ShopSmart Store</a><a href="/support" className="underline">Help and tracking</a></header>{children}<footer className="mt-10 text-sm text-slate-600">© TLjFx · Thatho · Lesotho</footer></body></html>;
}

import { db } from "@/lib/db";
export const dynamic = "force-dynamic";

export default async function Store({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  const items = (
    await db.product.findMany({
      where: { costCents: { gt: 0 } },
      include: { variants: true },
    })
  ).filter((p) => p.priceCents > p.costCents);

  if (!items.length) return <p>New products are on the way.</p>;

  return (
    <main className="grid gap-8 sm:grid-cols-2">
      {items.map((p) => (
        <article key={p.id}>
          <img
            src={(p.images as any)?.[0]?.src}
            alt={p.name}
            className="w-full aspect-square object-cover bg-slate-100"
          />
          <h2 className="font-bold mt-2">{p.name}</h2>
          <p>US${(p.priceCents / 100).toFixed(2)}</p>
          <details>
            <summary className="cursor-pointer underline">Buy this</summary>
            <form action="/api/checkout" method="post" className="space-y-2 mt-2">
              <input type="hidden" name="ref" value={ref ?? ""} />
              <select name="item">
                {p.variants.length ? (
                  p.variants.map((v) => (
                    <option key={v.id} value={`${p.id}:${v.id}`}>
                      {(v.attributes as any[]).map((a) => a.option).join(" / ")} – US$
                      {((v.priceCents || p.priceCents) / 100).toFixed(2)}
                    </option>
                  ))
                ) : (
                  <option value={p.id}>Standard</option>
                )}
              </select>
              <input name="quantity" type="number" min="1" max="20" defaultValue="1" />
              {[
                "email",
                "first_name",
                "last_name",
                "phone",
                "address",
                "city",
                "postcode",
                "country",
              ].map((n) => (
                <input
                  key={n}
                  name={n}
                  required={n !== "postcode"}
                  type={n === "email" ? "email" : "text"}
                  placeholder={n.replace("_", " ")}
                />
              ))}
              <select name="payment_method" required>
                <option value="slb">Standard Lesotho Bank (EFT)</option>
                <option value="fnb">FNB Lesotho (EFT)</option>
                <option value="postbank">Lesotho PostBank (EFT)</option>
                <option value="mpesa">Vodacom M-Pesa</option>
                <option value="ecocash">Econet EcoCash</option>
              </select>
              <button>Place order</button>
            </form>
          </details>
        </article>
      ))}
    </main>
  );
}

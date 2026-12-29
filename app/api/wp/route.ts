export const dynamic = "force-dynamic";
export function GET() {
  const b = process.env.APP_URL!.replace(/\/$/, "");
  return Response.json({ name: "ShopSmart Store", url: b, home: b, namespaces: ["wp/v2", "wc/v3"],
    authentication: { oauth1: { request: `${b}/oauth1/request`, authorize: `${b}/oauth1/authorize`, access: `${b}/oauth1/access`, version: "0.1" } } });
}

import { redirectOrNotFound } from "@/lib/data/redirects";

/** Any URL without a route: Shopify URL redirect, else 404. */
export default async function CatchAll({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  return redirectOrNotFound(`/${slug.map(encodeURIComponent).join("/")}`);
}

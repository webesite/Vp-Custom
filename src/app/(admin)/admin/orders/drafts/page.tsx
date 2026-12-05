import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listDraftOrders } from "@/lib/admin/order-workflow";
import { ADMIN_BRAND } from "@/lib/admin/brand";
import { PageHeader } from "../../_components/ui";
import { DraftsClient } from "./drafts-client";

export const dynamic = "force-dynamic";
export const metadata = { title: `Draft orders | ${ADMIN_BRAND.adminTitle}` };

export default async function DraftOrdersPage() {
  const drafts = await listDraftOrders();
  return (
    <>
      <PageHeader
        title="Draft orders"
        subtitle="Phone or WhatsApp orders before converting into live orders."
        actions={
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 hover:bg-white/25"
          >
            <ArrowLeft size={14} /> Back to orders
          </Link>
        }
      />
      <DraftsClient
        initial={drafts.map((d) => ({
          id: String(d.id),
          name: d.name,
          email: d.email || "",
          phone: d.phone || "",
          total: Number(d.total || 0).toFixed(2),
          currency: d.currency || "AED",
          status: d.status,
          note: d.note || "",
          createdAt: d.created_at.toISOString(),
        }))}
      />
    </>
  );
}

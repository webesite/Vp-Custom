import { ADMIN_BRAND } from "@/lib/admin/brand";
import { guard } from "@/lib/admin/guard";
import { PERMISSIONS, ROLE_PRESETS } from "@/lib/admin/staff";
import { PageHeader } from "../_components/ui";
import { listStaffWithDetails } from "./data";
import { StaffManager } from "./staff-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: `Staff & access | ${ADMIN_BRAND.adminTitle}` };

export default async function StaffPage() {
  await guard();
  const staff = await listStaffWithDetails();
  return (
    <>
      <PageHeader
        title="Staff & access"
        subtitle="Give each person their own login and choose what they can see and do. They log in at /admin/login with their email and password. Only you (the owner) can open this page."
      />
      <StaffManager
        staff={staff}
        permissions={PERMISSIONS.map((p) => ({ ...p }))}
        presets={ROLE_PRESETS.map((r) => ({ ...r, perms: [...r.perms] }))}
      />
    </>
  );
}

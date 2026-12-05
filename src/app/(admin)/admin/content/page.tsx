import { redirect } from "next/navigation";
import { guard } from "@/lib/admin/guard";

export default async function ContentIndex() {
  await guard();
  redirect("/admin/content/hero");
}

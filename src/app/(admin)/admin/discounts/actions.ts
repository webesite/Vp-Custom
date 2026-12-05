"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { saveDiscounts, type DiscountCode } from "@/lib/admin/extras";

export async function saveDiscountsAction(list: DiscountCode[]) {
  try {
    const me = await requirePerm("settings");
    await saveDiscounts(list, me.name);
    revalidatePath("/admin/discounts");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

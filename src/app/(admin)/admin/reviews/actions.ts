"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { createReview, deleteReview, setReviewStatus } from "@/lib/admin/reviews";

export async function createReviewAction(input: Parameters<typeof createReview>[0]) {
  try {
    await requirePerm("catalog");
    await createReview(input);
    revalidatePath("/admin/reviews");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function setReviewStatusAction(id: string, status: "pending" | "approved" | "hidden") {
  try {
    await requirePerm("catalog");
    await setReviewStatus(id, status);
    revalidatePath("/admin/reviews");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteReviewAction(id: string) {
  try {
    await requirePerm("catalog");
    await deleteReview(id);
    revalidatePath("/admin/reviews");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

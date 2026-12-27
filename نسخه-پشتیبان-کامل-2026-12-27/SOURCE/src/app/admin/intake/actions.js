"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/supabase/admin";

export async function deleteClientIntakeRequest(formData) {
  let access;
  try {
    access = await requireAdmin();
  } catch {
    redirect("/admin/login?error=authorization");
  }

  if (!access?.configured || !access.user || !access.isAdmin
    || access.authenticationAvailable === false || access.adminCheckAvailable === false) {
    redirect("/admin/login?error=unauthorized");
  }

  const requestId = formData.get("requestId");
  if (typeof requestId !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    redirect("/admin/intake?error=delete");
  }

  const { error } = await access.supabase.rpc("delete_client_intake_request", {
    p_request_id: requestId,
  });
  if (error) redirect("/admin/intake?error=delete");

  revalidatePath("/admin/intake");
  redirect("/admin/intake?deleted=1");
}

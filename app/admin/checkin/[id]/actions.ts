"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function markReservationPickedUp(formData: FormData) {
  const reservationId = String(formData.get("reservation_id") || "").trim();

  if (!reservationId) {
    throw new Error("予約IDが不正です。");
  }

  const nowIso = new Date().toISOString();

  const { error: baggageUpdateError } = await supabaseAdmin
    .from("baggage_items")
    .update({
      status: "returned",
      returned_at: nowIso,
      updated_at: nowIso,
    })
    .eq("reservation_id", reservationId)
    .eq("status", "stored");

  if (baggageUpdateError) {
    throw new Error(`荷物返却更新エラー: ${baggageUpdateError.message}`);
  }

  const { error: reservationUpdateError } = await supabaseAdmin
    .from("reservations")
    .update({
      status: "picked_up",
      pickup_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", reservationId);

  if (reservationUpdateError) {
    throw new Error(`予約返却更新エラー: ${reservationUpdateError.message}`);
  }

  revalidatePath("/admin/checkin");
}
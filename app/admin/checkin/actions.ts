"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";

type ReservationRow = {
  id: string;
  baggage_count: number;
  status: string;
};

type BaggageItemRow = {
  item_no: number;
};

export async function checkInReservation(formData: FormData) {
  const reservationId = String(formData.get("reservation_id") || "").trim();

  if (!reservationId) {
    throw new Error("予約IDが不正です。");
  }

  const { data: reservation, error: reservationError } = await supabaseAdmin
    .from("reservations")
    .select("id, baggage_count, status")
    .eq("id", reservationId)
    .single<ReservationRow>();

  if (reservationError || !reservation) {
    throw new Error("予約情報の取得に失敗しました。");
  }

  if (reservation.status === "checked_in") {
    revalidatePath("/admin/checkin");
    return;
  }

  if (reservation.status === "cancelled") {
    throw new Error("キャンセル済み予約は預かり登録できません。");
  }

  const { data: existingItems, error: existingItemsError } = await supabaseAdmin
    .from("baggage_items")
    .select("item_no")
    .eq("reservation_id", reservationId)
    .order("item_no", { ascending: true })
    .returns<BaggageItemRow[]>();

  if (existingItemsError) {
    throw new Error("荷物明細の取得に失敗しました。");
  }

  const existingCount = existingItems?.length ?? 0;
  const targetCount = reservation.baggage_count;

  if (existingCount < targetCount) {
    const startNo = existingCount + 1;
    const rows = Array.from({ length: targetCount - existingCount }).map((_, i) => ({
      reservation_id: reservationId,
      item_no: startNo + i,
      status: "stored",
      checked_in_at: new Date().toISOString(),
    }));

    const { error: insertError } = await supabaseAdmin
      .from("baggage_items")
      .insert(rows);

    if (insertError) {
      throw new Error(`荷物明細の登録に失敗しました: ${insertError.message}`);
    }
  } else {
    const { error: updateItemsError } = await supabaseAdmin
      .from("baggage_items")
      .update({
        status: "stored",
        checked_in_at: new Date().toISOString(),
      })
      .eq("reservation_id", reservationId);

    if (updateItemsError) {
      throw new Error(`荷物明細の更新に失敗しました: ${updateItemsError.message}`);
    }
  }

  const { error: updateReservationError } = await supabaseAdmin
    .from("reservations")
    .update({
      status: "checked_in",
      checkin_at: new Date().toISOString(),
    })
    .eq("id", reservationId);

  if (updateReservationError) {
    throw new Error(`予約ステータス更新に失敗しました: ${updateReservationError.message}`);
  }

  revalidatePath("/admin/checkin");
}
"use server";

import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";

function getTodayJst() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

export async function createWalkinReservation(formData: FormData) {
  const locationId = String(formData.get("location_id") || "").trim();
  const customerName = String(formData.get("customer_name") || "").trim();
  const customerPhone = String(formData.get("customer_phone") || "").trim();
  const visitDate = String(formData.get("visit_date") || "").trim() || getTodayJst();
  const visitTime = String(formData.get("visit_time") || "").trim();
  const baggageCount = Number(formData.get("baggage_count") || 0);
  const note = String(formData.get("note") || "").trim();

  if (!locationId) {
    throw new Error("拠点を選択してください。");
  }

  if (!customerName) {
    throw new Error("お名前を入力してください。");
  }

  if (!customerPhone) {
    throw new Error("電話番号を入力してください。");
  }

  if (!visitTime) {
    throw new Error("来店時間を入力してください。");
  }

  if (!baggageCount || baggageCount < 1) {
    throw new Error("荷物数を正しく入力してください。");
  }

  const { data, error } = await supabaseAdmin
    .from("reservations")
    .insert([
      {
        location_id: locationId,
        customer_name: customerName,
        customer_phone: customerPhone,
        visit_date: visitDate,
        visit_time: visitTime,
        baggage_count: baggageCount,
        source_type: "walkin",
        status: "reserved",
        note: note || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ])
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(`飛び込み受付の登録に失敗しました: ${error?.message ?? "unknown error"}`);
  }

  redirect(`/admin/checkin/${data.id}`);
}
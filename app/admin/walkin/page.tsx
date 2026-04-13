import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createWalkinReservation } from "./actions";

type LocationRow = {
  id: string;
  code: string;
  name_ja: string;
};

function getTodayJst() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

function getCurrentTimeJst() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(11, 16);
}

export default async function AdminWalkinPage() {
  const { data: locations, error } = await supabaseAdmin
    .from("locations")
    .select("id, code, name_ja")
    .order("sort_order", { ascending: true })
    .returns<LocationRow[]>();

  if (error) {
    throw new Error(`拠点取得エラー: ${error.message}`);
  }

  return (
    <main className="min-h-screen bg-[#f5f1e8] px-4 py-8 text-zinc-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#8b6b47]">
              Admin Walk-In
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-[#1f2733]">
              飛び込み受付追加
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              予約なしで来店されたお客様を、その場で受付登録します。
            </p>
          </div>

          <Link
            href="/admin/checkin"
            className="rounded-2xl border border-[#d7ccb8] bg-white px-4 py-2 text-sm text-[#1f2733]"
          >
            一覧へ戻る
          </Link>
        </div>

        <div className="rounded-[28px] border border-[#e2d7c6] bg-white/80 p-6 shadow-sm">
          <form action={createWalkinReservation} className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                  拠点
                </label>
                <select
                  name="location_id"
                  className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                  defaultValue=""
                >
                  <option value="" disabled>
                    拠点を選択してください
                  </option>
                  {locations?.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name_ja}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                  来店日
                </label>
                <input
                  type="date"
                  name="visit_date"
                  defaultValue={getTodayJst()}
                  className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                  お名前
                </label>
                <input
                  type="text"
                  name="customer_name"
                  placeholder="例：山田 太郎"
                  className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                  電話番号
                </label>
                <input
                  type="tel"
                  name="customer_phone"
                  placeholder="例：09012345678"
                  className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                  来店時間
                </label>
                <input
                  type="time"
                  name="visit_time"
                  defaultValue={getCurrentTimeJst()}
                  className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                  荷物数
                </label>
                <input
                  type="number"
                  name="baggage_count"
                  min={1}
                  defaultValue={1}
                  className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                備考
              </label>
              <textarea
                name="note"
                rows={4}
                placeholder="任意入力"
                className="w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 py-3 text-sm outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-2 h-12 rounded-2xl bg-[#1f2733] text-sm font-medium text-white"
            >
              飛び込み受付を登録する
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { markReservationPickedUp } from "./actions";

type SearchParams = Promise<{
  date?: string;
  location?: string;
  keyword?: string;
  status?: string;
}>;

type LocationRow = {
  id: string;
  code: string;
  name_ja: string;
};

type ReservationListRow = {
  id: string;
  reservation_no: string;
  customer_name: string;
  customer_phone: string;
  visit_date: string;
  visit_time: string;
  baggage_count: number;
  status: string;
  source_type: string;
  location_id: string;
  locations: {
    name_ja: string;
  } | null;
};

function getTodayJst() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function buildCheckinHref({
  date,
  location,
  keyword,
  status,
}: {
  date: string;
  location: string;
  keyword: string;
  status: string;
}) {
  const params = new URLSearchParams();
  params.set("date", date);
  if (location) params.set("location", location);
  if (keyword) params.set("keyword", keyword);
  if (status) params.set("status", status);
  return `/admin/checkin?${params.toString()}`;
}

export default async function AdminCheckinPage(props: {
  searchParams: SearchParams;
}) {
  const searchParams = await props.searchParams;
  const selectedDate = searchParams.date || getTodayJst();
  const selectedLocation = searchParams.location || "";
  const keyword = searchParams.keyword || "";
  const selectedStatus = searchParams.status || "all";

  const prevDate = addDays(selectedDate, -1);
  const nextDate = addDays(selectedDate, 1);

  const { data: locations, error: locationsError } = await supabaseAdmin
    .from("locations")
    .select("id, code, name_ja")
    .order("sort_order", { ascending: true })
    .returns<LocationRow[]>();

  if (locationsError) {
    throw new Error(`拠点取得エラー: ${locationsError.message}`);
  }

  let query = supabaseAdmin
    .from("reservations")
    .select(`
      id,
      reservation_no,
      customer_name,
      customer_phone,
      visit_date,
      visit_time,
      baggage_count,
      status,
      source_type,
      location_id,
      locations(name_ja)
    `)
    .eq("visit_date", selectedDate)
    .neq("status", "cancelled")
    .order("visit_time", { ascending: true });

  if (selectedLocation) {
    query = query.eq("location_id", selectedLocation);
  }

  if (selectedStatus !== "all") {
    query = query.eq("status", selectedStatus);
  }

  if (keyword.trim()) {
    const safeKeyword = keyword.trim();
    query = query.or(
      `reservation_no.ilike.%${safeKeyword}%,customer_name.ilike.%${safeKeyword}%,customer_phone.ilike.%${safeKeyword}%`
    );
  }

  const { data: reservations, error: reservationsError } = await query.returns<
    ReservationListRow[]
  >();

  if (reservationsError) {
    throw new Error(`予約一覧取得エラー: ${reservationsError.message}`);
  }

  const reservedCount =
    reservations?.filter((r) => r.status === "reserved").length ?? 0;
  const checkedInCount =
    reservations?.filter((r) => r.status === "checked_in").length ?? 0;
  const pickedUpCount =
    reservations?.filter((r) => r.status === "picked_up").length ?? 0;

  return (
    <main className="min-h-screen bg-[#f5f1e8] px-4 py-8 text-zinc-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3">
            <p className="text-xs uppercase tracking-[0.3em] text-[#8b6b47]">
              Admin Check-In
            </p>
            <h1 className="text-3xl font-semibold text-[#1f2733]">
              預かり登録管理
            </h1>
            <p className="text-sm text-zinc-600">
              対象日の予約を確認し、来店した予約を預かり登録・返却処理します。
            </p>
          </div>

          <Link
            href="/admin/walkin"
            className="inline-flex h-11 items-center rounded-2xl bg-[#1f2733] px-5 text-sm font-medium text-white"
          >
            飛び込み受付を追加
          </Link>
        </div>

        <div className="rounded-[28px] border border-[#e2d7c6] bg-white/80 p-5 shadow-sm sm:p-6">
          <form className="grid gap-4 lg:grid-cols-[320px_1fr_1fr_auto] lg:items-end">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                対象日
              </label>

              <div className="flex items-center gap-2">
                <Link
                  href={buildCheckinHref({
                    date: prevDate,
                    location: selectedLocation,
                    keyword,
                    status: selectedStatus,
                  })}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ddd2c0] bg-white text-lg text-[#1f2733]"
                >
                  {"<"}
                </Link>

                <input
                  type="date"
                  name="date"
                  defaultValue={selectedDate}
                  className="h-12 min-w-0 flex-1 rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
                />

                <Link
                  href={buildCheckinHref({
                    date: nextDate,
                    location: selectedLocation,
                    keyword,
                    status: selectedStatus,
                  })}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ddd2c0] bg-white text-lg text-[#1f2733]"
                >
                  {">"}
                </Link>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                拠点
              </label>
              <select
                name="location"
                defaultValue={selectedLocation}
                className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
              >
                <option value="">全拠点</option>
                {locations?.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name_ja}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                キーワード検索
              </label>
              <input
                type="text"
                name="keyword"
                defaultValue={keyword}
                placeholder="予約番号・名前・電話番号"
                className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm outline-none"
              />
            </div>

            <button
              type="submit"
              className="h-12 rounded-2xl bg-[#1f2733] px-6 text-sm font-medium text-white"
            >
              絞り込み
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href={buildCheckinHref({
                date: selectedDate,
                location: selectedLocation,
                keyword,
                status: "all",
              })}
              className={`rounded-full px-4 py-2 text-sm ${
                selectedStatus === "all"
                  ? "bg-[#1f2733] text-white"
                  : "border border-[#ddd2c0] bg-white text-[#1f2733]"
              }`}
            >
              すべて
            </Link>

            <Link
              href={buildCheckinHref({
                date: selectedDate,
                location: selectedLocation,
                keyword,
                status: "reserved",
              })}
              className={`rounded-full px-4 py-2 text-sm ${
                selectedStatus === "reserved"
                  ? "bg-[#1f2733] text-white"
                  : "border border-[#ddd2c0] bg-white text-[#1f2733]"
              }`}
            >
              予約中 {reservedCount}
            </Link>

            <Link
              href={buildCheckinHref({
                date: selectedDate,
                location: selectedLocation,
                keyword,
                status: "checked_in",
              })}
              className={`rounded-full px-4 py-2 text-sm ${
                selectedStatus === "checked_in"
                  ? "bg-[#1f2733] text-white"
                  : "border border-[#ddd2c0] bg-white text-[#1f2733]"
              }`}
            >
              預かり済 {checkedInCount}
            </Link>

            <Link
              href={buildCheckinHref({
                date: selectedDate,
                location: selectedLocation,
                keyword,
                status: "picked_up",
              })}
              className={`rounded-full px-4 py-2 text-sm ${
                selectedStatus === "picked_up"
                  ? "bg-[#1f2733] text-white"
                  : "border border-[#ddd2c0] bg-white text-[#1f2733]"
              }`}
            >
              受け渡し完了 {pickedUpCount}
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-[28px] border border-[#e2d7c6] bg-white/80 p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[#1f2733]">予約一覧</h2>
            <div className="text-sm text-zinc-500">
              {selectedDate} / {reservations?.length ?? 0} 件
            </div>
          </div>

          <div className="space-y-4">
            {reservations && reservations.length > 0 ? (
              reservations.map((reservation) => {
                const isReserved = reservation.status === "reserved";
                const isCheckedIn = reservation.status === "checked_in";
                const isPickedUp = reservation.status === "picked_up";

                const badgeStyle = isPickedUp
                  ? "bg-sky-100 text-sky-700"
                  : isCheckedIn
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700";

                const badgeLabel = isPickedUp
                  ? "受け渡し完了"
                  : isCheckedIn
                    ? "預かり済"
                    : "予約中";

                return (
                  <div
                    key={reservation.id}
                    className="rounded-3xl border border-[#e7dccb] bg-[#fcfaf6] p-5"
                  >
                    <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
                      <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4 lg:grid-cols-8">
                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">予約番号</p>
                          <p className="mt-1 truncate text-sm font-semibold text-[#1f2733]">
                            {reservation.reservation_no}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">お客様名</p>
                          <p className="mt-1 truncate text-sm font-semibold text-[#1f2733]">
                            {reservation.customer_name}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">電話番号</p>
                          <p className="mt-1 truncate text-sm font-semibold text-[#1f2733]">
                            {reservation.customer_phone}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">来店予定</p>
                          <p className="mt-1 text-sm font-semibold text-[#1f2733]">
                            {reservation.visit_time}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">荷物数</p>
                          <p className="mt-1 text-sm font-semibold text-[#1f2733]">
                            {reservation.baggage_count} 個
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">拠点</p>
                          <p className="mt-1 text-sm font-semibold leading-5 text-[#1f2733]">
                            {reservation.locations?.name_ja ?? "-"}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">受付種別</p>
                          <p className="mt-1 text-sm font-semibold text-[#1f2733]">
                            {reservation.source_type === "walkin"
                              ? "飛び込み"
                              : "Web予約"}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500">状態</p>
                          <span
                            className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-medium ${badgeStyle}`}
                          >
                            {badgeLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {isReserved && (
                          <Link
                            href={`/admin/checkin/${reservation.id}`}
                            className="inline-flex h-11 items-center rounded-2xl bg-[#1f2733] px-5 text-sm font-medium text-white"
                          >
                            預かり詳細入力
                          </Link>
                        )}

                        {isCheckedIn && (
                          <form action={markReservationPickedUp}>
                            <input
                              type="hidden"
                              name="reservation_id"
                              value={reservation.id}
                            />
                            <button
                              type="submit"
                              className="inline-flex h-11 items-center rounded-2xl bg-[#7c5a3b] px-5 text-sm font-medium text-white"
                            >
                              受け渡し完了
                            </button>
                          </form>
                        )}

                        {isPickedUp && (
                          <span className="inline-flex h-11 items-center rounded-2xl bg-zinc-400 px-5 text-sm font-medium text-white">
                            返却済
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-3xl border border-dashed border-[#d8ccb8] bg-[#faf6ef] p-10 text-center text-sm text-zinc-500">
                条件に一致する予約はありません。
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
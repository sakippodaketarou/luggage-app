"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type LocationRow = {
  id: string;
  code: string;
  name_ja: string;
  max_capacity_per_day: number;
  business_hours_note: string | null;
};

type ReservationSummaryRow = {
  location_id: string;
  location_code: string;
  location_name_ja: string;
  max_capacity_per_day: number;
  visit_date: string | null;
  reserved_baggage_count: number;
  actual_checked_in_count: number;
  available_baggage_count: number;
};

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

const locationVisualMap: Record<
  string,
  {
    title: string;
    subtitle: string;
    description: string;
  }
> = {
  one_fukuoka_b2f: {
    title: "ONE FUKUOKA BLDG.",
    subtitle: "商業施設で預ける",
    description: "ショッピングや食事の前に、荷物を預けて身軽に。",
  },
  fukuoka_airport_counter: {
    title: "福岡空港",
    subtitle: "空港で預ける",
    description: "到着後すぐ、または出発前の一時利用にも対応。",
  },
  hakata_jr_counter: {
    title: "博多駅JR",
    subtitle: "駅で預ける",
    description: "博多駅周辺の観光を快適に。",
  },
};

function getTodayJst() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

export default function LocationPage({ params }: PageProps) {
  const [code, setCode] = useState<string>("");
  const [location, setLocation] = useState<LocationRow | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const [loadingReservation, setLoadingReservation] = useState(false);

  const today = getTodayJst();

  const [summary, setSummary] = useState<ReservationSummaryRow | null>(null);

  const [form, setForm] = useState({
    visit_date: today,
    visit_time: "",
    customer_name: "",
    customer_phone: "",
    baggage_count: 1,
  });

  useEffect(() => {
    (async () => {
      const resolved = await params;
      setCode(resolved.code);
    })();
  }, [params]);

  useEffect(() => {
    if (!code) return;
    fetchLocation();
  }, [code]);

  useEffect(() => {
    if (!location) return;
    fetchCapacity(form.visit_date);
  }, [location, form.visit_date]);

  const fetchLocation = async () => {
    setLoadingLocation(true);

    const { data, error } = await supabase
      .from("locations")
      .select("id, code, name_ja, max_capacity_per_day, business_hours_note")
      .eq("code", code)
      .single();

    setLoadingLocation(false);

    if (error || !data) {
      console.error("拠点取得エラー:", error);
      setLocation(null);
      return;
    }

    setLocation(data);
  };

  const fetchCapacity = async (targetDate: string) => {
    if (!location) return;

    const { data, error } = await supabase
      .from("v_location_daily_capacity")
      .select(
        "location_id, location_code, location_name_ja, max_capacity_per_day, visit_date, reserved_baggage_count, actual_checked_in_count, available_baggage_count"
      )
      .eq("location_id", location.id)
      .eq("visit_date", targetDate)
      .maybeSingle();

    if (error) {
      console.error("空き状況取得エラー:", error);
      return;
    }

    if (data) {
      setSummary(data);
      return;
    }

    setSummary({
      location_id: location.id,
      location_code: location.code,
      location_name_ja: location.name_ja,
      max_capacity_per_day: location.max_capacity_per_day,
      visit_date: targetDate,
      reserved_baggage_count: 0,
      actual_checked_in_count: 0,
      available_baggage_count: location.max_capacity_per_day,
    });
  };

  const visual = useMemo(() => {
    return (
      locationVisualMap[code] ?? {
        title: location?.name_ja ?? "営業所",
        subtitle: "手荷物を預ける",
        description: "ご利用前に空き状況をご確認ください。",
      }
    );
  }, [code, location]);

  const receptionStatus = useMemo(() => {
    if (!summary) {
      return { label: "確認中", className: "bg-zinc-200 text-zinc-700" };
    }

    if (summary.available_baggage_count <= 0) {
      return {
        label: "受付停止",
        className: "bg-red-100 text-red-700",
      };
    }

    if (summary.available_baggage_count <= 10) {
      return {
        label: "残りわずか",
        className: "bg-amber-100 text-amber-700",
      };
    }

    return {
      label: "予約受付中",
      className: "bg-emerald-100 text-emerald-700",
    };
  }, [summary]);

  const availabilityRate = useMemo(() => {
    if (!summary || !location?.max_capacity_per_day) return 0;

    const rate =
      summary.available_baggage_count / Math.max(location.max_capacity_per_day, 1);

    return Math.max(0, Math.min(1, rate));
  }, [summary, location]);

  const handleSubmit = async () => {
    if (!location) return;

    if (
      !form.visit_date ||
      !form.visit_time ||
      !form.customer_name ||
      !form.customer_phone ||
      form.baggage_count < 1
    ) {
      alert("未入力の項目があります。");
      return;
    }

    if (summary && form.baggage_count > summary.available_baggage_count) {
      alert("空き数を超える荷物数は予約できません。");
      return;
    }

    setLoadingReservation(true);

    const { error } = await supabase.from("reservations").insert([
      {
        location_id: location.id,
        visit_date: form.visit_date,
        visit_time: form.visit_time,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        baggage_count: form.baggage_count,
        source_type: "web",
      },
    ]);

    setLoadingReservation(false);

    if (error) {
      alert("エラー: " + error.message);
      return;
    }

    alert("予約が完了しました。");

    setForm({
      visit_date: today,
      visit_time: "",
      customer_name: "",
      customer_phone: "",
      baggage_count: 1,
    });

    fetchCapacity(today);
  };

  if (!loadingLocation && !location) {
    notFound();
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f3eb] text-zinc-900">
      <section className="relative min-h-screen overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#d9c7a3_0%,#8c6b4f_28%,#2c3443_70%,#1f2733_100%)]" />
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute left-[-8%] top-[34%] h-[220px] w-[130%] rotate-[-12deg] bg-[#e9ddc7]/90 shadow-2xl" />
        <div className="absolute left-[-10%] top-[54%] h-[220px] w-[130%] rotate-[12deg] bg-[#273245]/88 shadow-2xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12">
          <header className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/70">
                Fukuoka Luggage Service
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
                手荷物一時預かりサービス
              </h1>
            </div>

            <Link
              href="/"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-white backdrop-blur"
            >
              ホームへ戻る
            </Link>
          </header>

          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_0.95fr] lg:items-start">
            <div className="relative z-10 max-w-2xl">
              <p className="text-sm uppercase tracking-[0.25em] text-white/70">
                Location Detail
              </p>
              <h2 className="mt-4 text-4xl font-semibold leading-tight text-white sm:text-6xl">
                {visual.title}
              </h2>

              <p className="mt-4 text-lg text-white/85">{visual.subtitle}</p>

              <p className="mt-6 max-w-2xl text-sm leading-8 text-white/90 sm:text-base">
                {visual.description}
                <br />
                ご利用予定日ごとの予約状況を確認の上、下記フォームよりご予約ください。
              </p>

              <div className="mt-10 max-w-xl">
                <div className="rounded-[32px] border border-white/15 bg-white/10 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.18)] backdrop-blur">
                  <p className="text-sm uppercase tracking-[0.2em] text-white/65">
                    Availability
                  </p>

                  <div className="mt-6 flex flex-col items-center justify-center">
                    <div className="relative flex h-[240px] w-[240px] items-center justify-center">
                      <svg
                        viewBox="0 0 120 120"
                        className="-rotate-90 h-full w-full drop-shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
                      >
                        <circle
                          cx="60"
                          cy="60"
                          r="42"
                          fill="none"
                          stroke="rgba(255,255,255,0.16)"
                          strokeWidth="10"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="42"
                          fill="none"
                          stroke="#8fb7a2"
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 42}
                          strokeDashoffset={
                            2 *
                            Math.PI *
                            42 *
                            (1 - availabilityRate)
                          }
                        />
                      </svg>

                      <div className="absolute flex h-[150px] w-[150px] flex-col items-center justify-center rounded-full border border-white/15 bg-[radial-gradient(circle_at_top,#ffffff_0%,#efe5d6_70%,#e5d8c3_100%)] shadow-[inset_0_8px_18px_rgba(255,255,255,0.7),0_10px_30px_rgba(0,0,0,0.18)]">
                        <span className="text-[13px] uppercase tracking-[0.18em] text-[#7a6a58]">
                          空き数
                        </span>

                        <div className="mt-2 flex items-end gap-1">
                          <span className="text-4xl font-bold leading-none text-[#1f2733]">
                            {summary?.available_baggage_count ?? "-"}
                          </span>
                          <span className="pb-1 text-sm text-[#6e6257]">個</span>
                        </div>

                        <div className="mt-3 flex gap-2 text-xs text-[#8b7b68]">
                          <span>予約 {summary?.reserved_baggage_count ?? 0}</span>
                          <span>｜</span>
                          <span>預かり {summary?.actual_checked_in_count ?? 0}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <span
                        className={`inline-flex rounded-full px-4 py-2 text-sm font-medium shadow-sm ${receptionStatus.className}`}
                      >
                        {receptionStatus.label}
                      </span>
                    </div>
                  </div>

                  <div className="mt-8 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
                      <p className="text-xs text-white/60">対象日</p>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {form.visit_date}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
                      <p className="text-xs text-white/60">予約可能個数</p>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {location?.max_capacity_per_day ?? "-"}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
                      <p className="text-xs text-white/60">実空き数</p>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {summary?.available_baggage_count ?? "-"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-20 rounded-[28px] border border-white/20 bg-[#f8f3ea]/96 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.28)] backdrop-blur sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-[#8b6b47]">
                    Reservation Status
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-[#1f2733]">
                    予約状況確認
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#6e6257]">
                    日付を選択すると、その日の空き状況を確認できます。
                  </p>
                </div>

                <div
                  className={`rounded-full px-4 py-2 text-xs font-medium ${receptionStatus.className}`}
                >
                  {receptionStatus.label}
                </div>
              </div>

              <div className="grid gap-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                    ご利用予定日
                  </label>
                  <input
                    type="date"
                    value={form.visit_date}
                    onChange={(e) =>
                      setForm({ ...form, visit_date: e.target.value })
                    }
                    className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-[#8b6b47]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-[#efe3cf] p-4">
                    <p className="text-xs text-[#6e6257]">予約可能個数</p>
                    <p className="mt-2 text-xl font-semibold text-[#1f2733]">
                      {location?.max_capacity_per_day ?? "-"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#efe3cf] p-4">
                    <p className="text-xs text-[#6e6257]">実空き数</p>
                    <p className="mt-2 text-xl font-semibold text-[#1f2733]">
                      {summary?.available_baggage_count ?? "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 border-t border-[#ddd2c0] pt-6">
                <p className="text-xs uppercase tracking-[0.25em] text-[#8b6b47]">
                  Reservation Form
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-[#1f2733]">
                  ご予約入力
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#6e6257]">
                  空き状況を確認後、必要事項をご入力ください。
                </p>

                <div className="mt-5 grid gap-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                      来店予定時間
                    </label>
                    <input
                      type="time"
                      value={form.visit_time}
                      onChange={(e) =>
                        setForm({ ...form, visit_time: e.target.value })
                      }
                      className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-[#8b6b47]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                        お名前
                      </label>
                      <input
                        type="text"
                        placeholder="例：山田 太郎"
                        value={form.customer_name}
                        onChange={(e) =>
                          setForm({ ...form, customer_name: e.target.value })
                        }
                        className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-[#8b6b47]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                        電話番号
                      </label>
                      <input
                        type="tel"
                        placeholder="例：09012345678"
                        value={form.customer_phone}
                        onChange={(e) =>
                          setForm({ ...form, customer_phone: e.target.value })
                        }
                        className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-[#8b6b47]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#4b3b2d]">
                      荷物数
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.baggage_count}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          baggage_count: Number(e.target.value),
                        })
                      }
                      className="h-12 w-full rounded-2xl border border-[#ddd2c0] bg-white px-4 text-sm text-zinc-900 outline-none transition focus:border-[#8b6b47]"
                    />
                  </div>

                  {location?.business_hours_note && (
                    <div className="rounded-2xl bg-[#f2ebdf] p-4 text-sm leading-6 text-[#62574d]">
                      営業時間案内：{location.business_hours_note}
                    </div>
                  )}

                  <button
                    onClick={handleSubmit}
                    disabled={
                      loadingReservation ||
                      !summary ||
                      summary.available_baggage_count <= 0
                    }
                    className="mt-2 h-12 rounded-2xl bg-[#1f2733] text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loadingReservation ? "送信中..." : "予約する"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
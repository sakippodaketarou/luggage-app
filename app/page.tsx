import Link from "next/link";

const locations = [
  {
    code: "one_fukuoka_b2f",
    title: "ONE FUKUOKA BLDG.",
    subtitle: "商業施設で預ける",
    desc: "ショッピングや食事の前に、荷物を預けて身軽に。",
  },
  {
    code: "fukuoka_airport_counter",
    title: "福岡空港",
    subtitle: "空港で預ける",
    desc: "到着後すぐ、または出発前の一時利用にも対応。",
  },
  {
    code: "hakata_jr_counter",
    title: "博多駅JR",
    subtitle: "駅で預ける",
    desc: "博多駅周辺の観光を快適に。",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f3eb] text-zinc-900">
      <section className="relative min-h-screen overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#d9c7a3_0%,#8c6b4f_28%,#2c3443_70%,#1f2733_100%)]" />
        <div className="absolute inset-0 bg-black/20" />

        <div className="absolute left-[-8%] top-[34%] h-[220px] w-[130%] rotate-[-12deg] bg-[#e9ddc7]/90 shadow-2xl" />
        <div className="absolute left-[-10%] top-[54%] h-[220px] w-[130%] rotate-[12deg] bg-[#273245]/88 shadow-2xl" />

        <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-8 sm:px-8 lg:px-12">
          <header className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/70">
                Fukuoka Luggage Service
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
                手荷物一時預かりサービス
              </h1>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 p-1 backdrop-blur">
              <button className="rounded-full bg-white px-4 py-2 text-xs font-medium text-[#1f2733]">
                JP
              </button>
              <button className="rounded-full px-4 py-2 text-xs font-medium text-white/85 transition hover:bg-white/10">
                EN
              </button>
              <button className="rounded-full px-4 py-2 text-xs font-medium text-white/85 transition hover:bg-white/10">
                中文
              </button>
            </div>
          </header>

          <div className="relative mt-12 grid flex-1 gap-10 lg:grid-cols-[1fr_0.95fr] lg:items-center">
            <div className="relative z-10 max-w-2xl">
              <h2 className="mt-4 text-4xl font-semibold leading-tight text-white sm:text-6xl">
                福岡の移動を、
                <br />
                もっと身軽に。
              </h2>

              <p className="mt-8 max-w-2xl text-sm leading-8 text-white/90 sm:text-base">
                ONE FUKUOKA BLDG.、福岡空港、博多駅JRのヤマト運輸の営業所にて、
                手荷物の一時預かり予約が可能です。
                ご利用予定の営業所を右から選択し、空き状況を確認の上、予約へお進みください。
              </p>
              
            </div>

            <div className="relative z-20 rounded-[28px] border border-white/20 bg-[#f8f3ea]/96 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.28)] backdrop-blur sm:p-7">
              <div className="mb-5">
                <p className="text-xs uppercase tracking-[0.25em] text-[#8b6b47]">
                  Locations
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-[#1f2733]">
                  ご利用場所を選ぶ
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#6e6257]">
                  ご希望の利用場所を選択すると、予約状況確認ページに進みます。
                </p>
              </div>

              <div className="grid gap-4">
                {locations.map((location) => (
                  <Link
                    key={location.code}
                    href={`/locations/${location.code}`}
                    className="group rounded-2xl border border-[#ddd2c0] bg-white px-5 py-5 transition hover:border-[#b79a72] hover:bg-[#f4eadb]"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1f2733]">
                          {location.title}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#8b6b47]">
                          {location.subtitle}
                        </p>
                        <p className="mt-2 text-sm text-[#6e6257]">
                          {location.desc}
                        </p>
                      </div>

                      <div className="shrink-0 rounded-full bg-[#1f2733] px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition group-hover:opacity-90">
                        予約状況を見る
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
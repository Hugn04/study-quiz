import {
  faArrowRight,
  faCheck,
  faFire,
  faGraduationCap,
  faLightbulb,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import ROUTES from "@/configs/routes";
import CountUp from "@/components/CountUp";
import { cn } from "@/lib/utils";
import { getSiteStats } from "@/services/home";

import LoginButton from "./login-button";

const actionBtn =
  "inline-flex h-13 items-center justify-center gap-2.5 rounded-full px-8 text-base font-semibold transition-all duration-200 hover:-translate-y-0.5 xsm:h-12 xsm:w-full";

/** Vào lần lượt: mỗi phần tử trong hero trễ thêm một nhịp. */
const enter =
  "animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-700 ease-out";

/** Số liệu thật từ API (cache vài phút, render thẳng vào HTML). */
async function HeroStats() {
  const stats = await getSiteStats();
  if (!stats) return null; // API lỗi → ẩn hàng số liệu (không để skeleton mãi)
  const items = [
    { value: stats.examples, label: "Đề thi" },
    { value: stats.questions, label: "Câu hỏi" },
    { value: stats.attempts, label: "Lượt làm bài" },
    { value: stats.users, label: "Thành viên" },
  ];
  return <StatsRow items={items} />;
}

function StatsRow({ items }: { items: { value: number; label: string }[] }) {
  return (
    <dl className="mt-10 grid max-w-[34rem] grid-cols-4 gap-6 border-t border-solid border-disable pt-6 xsm:mt-8 xsm:grid-cols-2 xsm:gap-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-xs text-text/55">{item.label}</dt>
          <dd className="mt-1 text-[1.75rem] font-bold text-text tabular-nums xsm:text-2xl">
            <CountUp
              value={item.value}
              className="text-[1.75rem] font-bold tabular-nums xsm:text-2xl"
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

const DEMO_OPTIONS = [
  { label: "A", text: "Dynamic Host Configuration Protocol", correct: true },
  { label: "B", text: "Dynamic Hold Configuration Protocol" },
  { label: "C", text: "Data Host Control Protocol" },
];

/** Minh hoạ giao diện làm bài (tĩnh) bên phải hero. */
function HeroPreview() {
  return (
    <div
      aria-hidden
      className="relative w-[30rem] shrink-0 animate-in fill-mode-both delay-300 duration-1000 ease-out select-none fade-in zoom-in-95 slide-in-from-right-8 xsm:hidden"
    >
      <div className="absolute -inset-8 -z-10 animate-drift rounded-[3rem] bg-linear-to-br from-primary/25 via-amber-300/15 to-transparent blur-2xl" />
      <div className="animate-float rotate-1 rounded-3xl border border-solid border-disable bg-surface p-6 shadow-[0_1.5rem_4rem_rgba(0,0,0,0.12)]">
        <div className="flex items-center justify-between text-xs text-text/55">
          <span className="text-xs font-semibold text-text">Câu 3/20</span>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            Một đáp án
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-disable/60">
          <div className="h-full w-[15%] origin-left animate-in fill-mode-both delay-1000 duration-700 bg-emerald-500 zoom-in-0" />
        </div>
        <p className="mt-4 font-semibold text-text">
          DHCP là viết tắt của cụm từ nào?
        </p>
        <div className="mt-4 flex flex-col gap-2.5">
          {DEMO_OPTIONS.map((o) => (
            <div
              key={o.label}
              className={cn(
                "flex items-center gap-3 rounded-xl border-2 border-solid px-3 py-2.5 text-sm text-text",
                o.correct
                  ? "animate-in fill-mode-both delay-1000 duration-500 border-emerald-500 bg-emerald-500/10 zoom-in-95"
                  : "border-disable opacity-60",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  o.correct ? "bg-emerald-500 text-white" : "bg-theme",
                )}
              >
                {o.correct ? <FontAwesomeIcon icon={faCheck} /> : o.label}
              </span>
              {o.text}
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-6 -left-10 flex -rotate-2 animate-float-slow items-center [animation-delay:-3s] gap-2.5 rounded-2xl border border-solid border-disable bg-surface px-4 py-3 shadow-[0_0.75rem_2rem_rgba(0,0,0,0.12)]">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
          <FontAwesomeIcon icon={faLightbulb} />
        </span>
        <div>
          <p className="text-sm font-semibold text-text">Giải thích chi tiết</p>
          <p className="text-xs text-text/55">ngay sau mỗi câu trả lời</p>
        </div>
      </div>
      <div className="absolute -top-5 -right-6 flex rotate-3 animate-float items-center [animation-delay:-1.5s] gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white shadow-[0_0.75rem_2rem_color-mix(in_srgb,var(--primary)_40%,transparent)]">
        <FontAwesomeIcon icon={faFire} />
        9,5 điểm
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pt-16 pb-20 xsm:px-4 xsm:pt-10 xsm:pb-12">
      {/* Nền: vầng sáng màu chủ đạo + lưới chấm mờ */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_srgb,var(--primary)_16%,transparent),transparent_55%),radial-gradient(circle_at_85%_30%,rgba(251,191,36,0.14),transparent_45%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(rgba(0,0,0,0.06)_1px,transparent_1px)] [background-size:1.5rem_1.5rem] [mask-image:linear-gradient(to_bottom,black,transparent_80%)] dark:[background-image:radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)]"
      />

      <div className="mx-auto flex w-full max-w-[75rem] items-center justify-between gap-16">
        <div className="max-w-[40rem] min-w-0">
          <span
            className={cn(
              enter,
              "inline-flex items-center gap-2 rounded-full border border-solid border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary",
            )}
          >
            <FontAwesomeIcon
              icon={faGraduationCap}
              className="animate-[wiggle_0.6s_ease-in-out_1.2s_2]"
            />
            Nền tảng ôn thi cho sinh viên HUBT
          </span>

          <h1
            className={cn(
              enter,
              "mt-6 text-[3.5rem] leading-[1.1] font-extrabold tracking-tight text-text delay-100 xsm:text-[2rem]",
            )}
          >
            Chinh phục kỳ thi,{" "}
            <span className="animate-shimmer bg-linear-to-r from-primary via-amber-400 to-primary bg-[length:200%_auto] bg-clip-text text-[3.5rem] leading-[1.1] font-extrabold text-transparent xsm:text-[2rem]">
              vững bước cùng HUBT
            </span>
          </h1>

          <p
            className={cn(
              enter,
              "mt-5 text-lg leading-relaxed text-text/70 delay-200 xsm:text-base",
            )}
          >
            Ngân hàng đề thi theo từng ngành, nhiều dạng câu hỏi, chấm điểm và
            giải thích ngay sau mỗi câu. Ôn đúng chỗ còn yếu, theo dõi tiến bộ
            qua từng lần làm bài.
          </p>

          <div
            className={cn(
              enter,
              "mt-8 flex flex-wrap gap-3 delay-300 xsm:flex-col",
            )}
          >
            <Link
              href={ROUTES.exams}
              className={cn(
                actionBtn,
                "group bg-primary text-white shadow-[0_0.75rem_2rem_color-mix(in_srgb,var(--primary)_35%,transparent)] hover:shadow-[0_1rem_2.5rem_color-mix(in_srgb,var(--primary)_45%,transparent)]",
              )}
            >
              Bắt đầu ôn luyện
              <FontAwesomeIcon
                icon={faArrowRight}
                className="text-sm transition-transform group-hover:translate-x-1"
              />
            </Link>
            <Link
              href="#noi-bat"
              className={cn(
                actionBtn,
                "group border border-solid border-disable bg-surface text-text hover:border-primary/50",
              )}
            >
              <FontAwesomeIcon
                icon={faFire}
                className="text-primary group-hover:animate-wiggle"
              />
              Đề nổi bật tháng này
            </Link>
            <LoginButton
              className={cn(
                actionBtn,
                "m-0! h-13! bg-transparent text-text/70 hover:text-primary xsm:h-12!",
              )}
            />
          </div>

          <div className={cn(enter, "delay-500")}>
            <HeroStats />
          </div>
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}

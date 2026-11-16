"use client";

import {
  faClock,
  faFileCirclePlus,
  faPenToSquare,
  faStar,
  faUserPlus,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { useEffect, useState } from "react";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";

import {
  formatNumber,
  PageHeader,
  Panel,
  StatCard,
} from "../../_components/ui";

type Analytics = {
  days: number;
  summary: {
    attempts: number;
    players: number;
    avg_score: number;
    avg_duration: number;
    new_users: number;
    new_examples: number;
  };
  daily: { date: string; attempts: number; users: number; examples: number }[];
  distribution: { from: number; to: number; total: number }[];
  by_sector: {
    name: string;
    slug: string;
    attempts: number;
    avg_score: number;
  }[];
  top_examples: {
    slug: string;
    name: string;
    attempts: number;
    players: number;
    avg_score: number;
  }[];
  hardest_questions: {
    id: number;
    content: string;
    slug: string;
    example_name: string;
    answered: number;
    correct_rate: number;
  }[];
};

const RANGES = [
  { value: "7", label: "7 ngày" },
  { value: "30", label: "30 ngày" },
  { value: "90", label: "90 ngày" },
];

const METRICS = [
  { key: "attempts", label: "Lượt thi" },
  { key: "users", label: "Người dùng mới" },
  { key: "examples", label: "Đề mới" },
] as const;

const dayLabel = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
};

const formatScore = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

const formatDuration = (s: number) =>
  s >= 60 ? `${Math.floor(s / 60)} phút ${s % 60}s` : `${s}s`;

/** Bước trục y "đẹp" (1, 2, 5 × 10ⁿ) cho ~4 vạch. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw)!;
  return step * 4;
}

/**
 * Cột theo ngày, 1 chuỗi số liệu (màu chủ đạo). Rê chuột / chạm vào cột → tooltip.
 * Lưới mờ, nhãn trục chỉ vài mốc để không rối.
 */
function DailyBars({
  points,
  label,
}: {
  points: { date: string; value: number }[];
  label: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const every = Math.ceil(points.length / 8);
  const total = points.reduce((s, p) => s + p.value, 0);
  const active = hover == null ? null : points[hover];

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-xs text-text/55">
          Tổng {label.toLowerCase()}:{" "}
          <b className="text-sm font-semibold text-text tabular-nums">
            {formatNumber(total)}
          </b>
        </p>
        <p className="h-4 text-xs text-text/70 tabular-nums" aria-live="polite">
          {active && (
            <>
              {dayLabel(active.date)}:{" "}
              <b className="text-xs font-semibold">
                {formatNumber(active.value)}
              </b>
            </>
          )}
        </p>
      </div>
      <div className="flex gap-2">
        {/* Trục y */}
        <div className="relative h-48 w-8 shrink-0 text-right xsm:h-40">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 translate-y-1/2 text-[0.6875rem] text-text/45 tabular-nums"
              style={{ bottom: `${(t / max) * 100}%` }}
            >
              {formatNumber(t)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="relative h-48 xsm:h-40"
            onMouseLeave={() => setHover(null)}
          >
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute inset-x-0 border-t border-solid border-disable/70"
                style={{ bottom: `${(t / max) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {points.map((p, i) => (
                <button
                  key={p.date}
                  type="button"
                  aria-label={`${dayLabel(p.date)}: ${p.value} ${label.toLowerCase()}`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => setHover(i)}
                  className="group flex h-full min-w-0 flex-1 cursor-default items-end outline-none"
                >
                  <span
                    className={cn(
                      "block w-full rounded-t-[4px] bg-primary transition-opacity",
                      hover != null && hover !== i && "opacity-45",
                    )}
                    style={{
                      height: p.value
                        ? `max(2px, ${(p.value / max) * 100}%)`
                        : 0,
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex gap-[2px]">
            {points.map((p, i) => (
              <span
                key={p.date}
                className="min-w-0 flex-1 text-center text-[0.625rem] whitespace-nowrap text-text/45"
              >
                {i % every === 0 ? dayLabel(p.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Thanh ngang đo một giá trị (điểm TB / tỉ lệ đúng). */
function Meter({
  value,
  max,
  tone,
}: {
  value: number;
  max: number;
  tone?: string;
}) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-disable/60">
      <span
        className={cn("block h-full rounded-full", tone ?? "bg-primary")}
        style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
      />
    </span>
  );
}

export default function AdminAnalytics() {
  const { showToast } = useGlobalContext();
  const [days, setDays] = useState("30");
  const [metric, setMetric] =
    useState<(typeof METRICS)[number]["key"]>("attempts");
  const [data, setData] = useState<Analytics>();
  const [loadedDays, setLoadedDays] = useState<string>();
  const loading = loadedDays !== days;

  useEffect(() => {
    let cancelled = false;
    request
      .get<Analytics>("admin/analytics", { params: { days } })
      .then(({ data }) => !cancelled && setData(data))
      .catch(() => !cancelled && showToast("Không tải được thống kê"))
      .finally(() => !cancelled && setLoadedDays(days));
    return () => {
      cancelled = true;
    };
  }, [days, showToast]);

  const s = data?.summary;
  const distMax = Math.max(
    1,
    ...(data?.distribution.map((d) => d.total) ?? [1]),
  );
  const metricLabel = METRICS.find((m) => m.key === metric)!.label;

  return (
    <>
      <PageHeader
        title="Thống kê"
        description="Hoạt động làm bài, điểm số và câu hỏi khó."
        actions={
          <div className="flex rounded-xl border border-solid border-disable bg-surface p-1">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={days === r.value}
                onClick={() => setDays(r.value)}
                className={cn(
                  "h-8 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors",
                  days === r.value
                    ? "bg-primary text-white"
                    : "text-text/65 hover:text-text",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      <div
        className={cn(
          "space-y-5 transition-opacity",
          loading && data && "opacity-60",
        )}
      >
        <div className="grid grid-cols-3 gap-4 xsm:grid-cols-2 xsm:gap-3">
          <StatCard icon={faPenToSquare} label="Lượt thi" value={s?.attempts} />
          <StatCard
            icon={faUsers}
            label="Người làm bài"
            value={s?.players}
            tone="sky"
          />
          <StatCard
            icon={faStar}
            label="Điểm trung bình"
            value={s ? Math.round(s.avg_score * 100) / 100 : null}
            hint="thang điểm 10"
            tone="emerald"
          />
          <StatCard
            icon={faClock}
            label="Thời gian làm TB (giây)"
            value={s?.avg_duration}
            hint={s ? formatDuration(s.avg_duration) : undefined}
            tone="violet"
          />
          <StatCard
            icon={faUserPlus}
            label="Người dùng mới"
            value={s?.new_users}
            tone="sky"
          />
          <StatCard
            icon={faFileCirclePlus}
            label="Đề mới"
            value={s?.new_examples}
          />
        </div>

        <Panel
          title="Theo ngày"
          extra={
            <div className="flex gap-1">
              {METRICS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={metric === m.key}
                  onClick={() => setMetric(m.key)}
                  className={cn(
                    "h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium transition-colors",
                    metric === m.key
                      ? "bg-primary/12 text-primary"
                      : "text-text/60 hover:bg-theme",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          }
        >
          <div className="p-5 xsm:p-4">
            {data ? (
              <DailyBars
                label={metricLabel}
                points={data.daily.map((d) => ({
                  date: d.date,
                  value: d[metric],
                }))}
              />
            ) : (
              <div className="h-56 animate-pulse rounded-xl bg-disable/40" />
            )}
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-5 xsm:grid-cols-1">
          <Panel title="Phân bố điểm">
            <div className="space-y-2 p-5 xsm:p-4">
              {data?.distribution.map((d) => (
                <div
                  key={d.from}
                  className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3"
                  title={`${d.total} lượt đạt ${d.from}–${d.to} điểm`}
                >
                  <span className="text-xs text-text/60 tabular-nums">
                    {d.from}–{d.to}
                  </span>
                  <span className="block h-3.5 overflow-hidden rounded-r-[4px] bg-theme">
                    <span
                      className="block h-full rounded-r-[4px] bg-primary"
                      style={{ width: `${(d.total / distMax) * 100}%` }}
                    />
                  </span>
                  <span className="text-right text-xs font-medium tabular-nums">
                    {formatNumber(d.total)}
                  </span>
                </div>
              )) ?? (
                <div className="h-56 animate-pulse rounded-xl bg-disable/40" />
              )}
            </div>
          </Panel>

          <Panel title="Theo ngành">
            {data && data.by_sector.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-text/55">
                Chưa có lượt thi.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-text/50">
                    <th className="px-5 py-2.5 font-medium">Ngành</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Lượt thi
                    </th>
                    <th className="w-[38%] px-5 py-2.5 font-medium">Điểm TB</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.by_sector.map((r) => (
                    <tr
                      key={r.slug}
                      className="border-t border-solid border-disable"
                    >
                      <td className="px-5 py-2.5 text-sm">{r.name}</td>
                      <td className="px-3 py-2.5 text-right text-sm tabular-nums">
                        {formatNumber(r.attempts)}
                      </td>
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <Meter value={r.avg_score} max={10} />
                          <span className="w-9 text-right text-xs tabular-nums">
                            {formatScore(r.avg_score)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </div>

        <Panel title="Đề được thi nhiều">
          {data && data.top_examples.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-text/55">
              Chưa có lượt thi.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-text/50">
                    <th className="px-5 py-2.5 font-medium">Đề thi</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Lượt thi
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Người làm
                    </th>
                    <th className="w-[28%] px-5 py-2.5 font-medium">Điểm TB</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.top_examples.map((r) => (
                    <tr
                      key={r.slug}
                      className="border-t border-solid border-disable"
                    >
                      <td className="max-w-0 px-5 py-2.5">
                        <Link
                          href={ROUTES.previewExample(r.slug)}
                          target="_blank"
                          className="block truncate text-sm font-medium hover:text-primary"
                        >
                          {r.name}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm tabular-nums">
                        {formatNumber(r.attempts)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm tabular-nums">
                        {formatNumber(r.players)}
                      </td>
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <Meter value={r.avg_score} max={10} />
                          <span className="w-9 text-right text-xs tabular-nums">
                            {formatScore(r.avg_score)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Câu khó nhất"
          extra={
            <span className="text-xs text-text/50">
              ≥ 5 lượt trả lời · tỉ lệ đúng thấp có thể là đáp án sai
            </span>
          }
        >
          {data && data.hardest_questions.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-text/55">
              Chưa đủ dữ liệu (cần ít nhất 5 lượt trả lời mỗi câu).
            </p>
          ) : (
            <ul className="divide-y divide-solid divide-disable">
              {data?.hardest_questions.map((q) => (
                <li
                  key={q.id}
                  className="flex items-center gap-4 px-5 py-3 xsm:flex-col xsm:items-stretch xsm:gap-2 xsm:px-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm">
                      {q.content || "(câu hỏi chỉ có ảnh)"}
                    </p>
                    <Link
                      href={ROUTES.adminEditExam(q.slug)}
                      className="mt-0.5 block truncate text-xs text-text/55 hover:text-primary"
                    >
                      {q.example_name} · {formatNumber(q.answered)} lượt trả lời
                    </Link>
                  </div>
                  <div className="flex w-40 shrink-0 items-center gap-2 xsm:w-full">
                    <Meter
                      value={q.correct_rate}
                      max={100}
                      tone={
                        q.correct_rate < 20 ? "bg-rose-500" : "bg-amber-500"
                      }
                    />
                    <span className="w-12 text-right text-xs font-semibold tabular-nums">
                      {q.correct_rate}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

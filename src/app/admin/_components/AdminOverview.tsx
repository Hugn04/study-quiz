"use client";

import {
  faCircleQuestion,
  faFileLines,
  faFire,
  faPenToSquare,
  faUserPen,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useEffect, useState } from "react";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import type { AdminStats } from "@/types/admin";
import { getMessageRole, isAdministrator } from "@/utils/roleController";

import OnlineNow from "./OnlineNow";
import { formatNumber, PageHeader, Panel, StatCard } from "./ui";

const ROLE_ORDER = ["administrator", "manager", "person", "ban"];
const ROLE_BAR: Record<string, string> = {
  administrator: "bg-primary",
  manager: "bg-violet-500",
  person: "bg-sky-500",
  ban: "bg-rose-500",
};

export default function AdminOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    request
      .get<AdminStats>("admin/stats")
      .then(({ data }) => setStats(data))
      .catch(() => setError(true));
  }, []);

  const roles = stats
    ? ROLE_ORDER.filter((r) => stats.users_by_role[r]).map((r) => ({
        role: r,
        total: stats.users_by_role[r],
      }))
    : [];

  return (
    <>
      <PageHeader
        title={`Xin chào, ${user?.name ?? ""}`}
        description={`Bạn đang đăng nhập với quyền ${getMessageRole(user?.role).toLowerCase()}.`}
      />

      {error && (
        <p className="mb-5 rounded-xl border border-solid border-rose-500/30 bg-rose-500/8 px-4 py-3 text-sm text-rose-600">
          Không tải được số liệu. Vui lòng thử lại.
        </p>
      )}

      <div className="grid grid-cols-4 gap-4 xsm:grid-cols-2 xsm:gap-2.5">
        <StatCard
          icon={faUsers}
          tone="sky"
          label="Người dùng"
          value={stats?.users}
          hint={stats && `+${formatNumber(stats.new_users_month)} tháng này`}
        />
        <StatCard
          icon={faFileLines}
          tone="orange"
          label="Đề thi"
          value={stats?.examples}
          hint={stats && `+${formatNumber(stats.new_examples_month)} tháng này`}
        />
        <StatCard
          icon={faCircleQuestion}
          tone="violet"
          label="Câu hỏi"
          value={stats?.questions}
        />
        <StatCard
          icon={faUserPen}
          tone="emerald"
          label="Lượt làm bài"
          value={stats?.attempts}
          hint={stats && `${formatNumber(stats.attempts_month)} tháng này`}
        />
      </div>

      <div className="mt-5 xsm:mt-3">
        <OnlineNow />
      </div>

      <div className="mt-5 grid grid-cols-[1.4fr_1fr] gap-5 xsm:mt-3 xsm:grid-cols-1 xsm:gap-3">
        <Panel
          title="Đề được thi nhiều nhất tháng này"
          extra={
            <Link
              href={ROUTES.adminExams}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Quản lý đề thi
            </Link>
          }
        >
          {stats && stats.top_examples_month.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-text/50">
              Tháng này chưa có lượt làm bài nào.
            </p>
          ) : (
            <ol className="divide-y divide-solid divide-disable">
              {(stats?.top_examples_month ?? []).map((exam, i) => (
                <li
                  key={exam.slug}
                  className="flex items-center gap-3 px-5 py-3 xsm:px-4"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-theme text-xs font-bold text-text/60">
                    {i + 1}
                  </span>
                  <Link
                    href={ROUTES.previewExample(exam.slug)}
                    className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary"
                  >
                    {exam.name}
                  </Link>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-text/60">
                    <FontAwesomeIcon
                      icon={faFire}
                      className="text-xs text-orange-500"
                    />
                    <span className="text-xs tabular-nums">
                      {formatNumber(exam.month_attempts)}
                    </span>
                  </span>
                  <Link
                    href={ROUTES.adminEditExam(exam.slug)}
                    aria-label={`Sửa đề ${exam.name}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text/50 hover:bg-theme hover:text-primary xsm:hidden"
                  >
                    <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
                  </Link>
                </li>
              ))}
              {!stats &&
                Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className="px-5 py-3.5">
                    <div className="h-5 animate-pulse rounded bg-disable/50" />
                  </li>
                ))}
            </ol>
          )}
        </Panel>

        <Panel
          title="Phân quyền người dùng"
          extra={
            isAdministrator(user?.role) && (
              <Link
                href={ROUTES.adminUsers}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Cấp quyền
              </Link>
            )
          }
        >
          <div className="flex flex-col gap-4 px-5 py-4 xsm:px-4">
            {roles.map(({ role, total }) => (
              <div key={role}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-sm">{getMessageRole(role)}</span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatNumber(total)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-theme">
                  <div
                    className={`h-full rounded-full ${ROLE_BAR[role] ?? "bg-sky-500"}`}
                    style={{
                      width: `${Math.max(2, (total / (stats?.users || 1)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {!stats && (
              <div className="h-24 animate-pulse rounded-xl bg-disable/50" />
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import Avatar from "@/components/Avatar";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { getMessageRole, hasAvatarFrame } from "@/utils/roleController";

import { formatNumber, Panel } from "./ui";

type OnlineResponse = {
  minutes: number;
  total: number;
  today: number;
  users: {
    uuid: string;
    name: string;
    avatar: string | null;
    role: string;
    last_seen_at: string;
  }[];
};

const REFRESH_MS = 30_000;

/** "vừa xong" / "3 phút trước". */
export function timeAgo(iso: string | null | undefined, now: number) {
  if (!iso) return "chưa từng";
  const sec = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (sec < 60) return "vừa xong";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.round(h / 24)} ngày trước`;
}

/** Người đang online (hoạt động trong 5 phút), tự làm mới mỗi 30 giây. */
export default function OnlineNow() {
  const [data, setData] = useState<OnlineResponse | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      request
        .get<OnlineResponse>("admin/online")
        .then(({ data }) => {
          if (cancelled) return;
          setData(data);
          setNow(Date.now());
        })
        .catch(() => {});
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <Panel
      title="Đang online"
      extra={
        <Link
          href={`${ROUTES.adminUsers}?online=1`}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Xem tất cả
        </Link>
      }
    >
      <div className="flex items-center gap-5 px-5 py-4 xsm:gap-4 xsm:px-4">
        <div className="flex shrink-0 items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
          </span>
          <div>
            <p className="text-3xl leading-none font-bold tabular-nums">
              {data ? formatNumber(data.total) : "–"}
            </p>
            <p className="mt-1 text-xs text-text/55">
              trong {data?.minutes ?? 5} phút qua
              {data && ` · ${formatNumber(data.today)} người hôm nay`}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-wrap justify-end gap-1.5 xsm:justify-start">
          {data?.users.slice(0, 12).map((u) => (
            <Link
              key={u.uuid}
              href={ROUTES.profile(u.uuid)}
              title={`${u.name} · ${getMessageRole(u.role)} · ${timeAgo(u.last_seen_at, now)}`}
              className="relative"
            >
              <Avatar
                url={u.avatar ?? ""}
                size={34}
                framed={hasAvatarFrame(u.role)}
              />
              <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-solid border-surface bg-emerald-500" />
            </Link>
          ))}
          {data && data.total > 12 && (
            <span className="flex h-[2.125rem] items-center rounded-full bg-theme px-2.5 text-xs font-semibold text-text/60">
              +{formatNumber(data.total - 12)}
            </span>
          )}
          {data?.total === 0 && (
            <p className="text-sm text-text/50">Chưa có ai đang online.</p>
          )}
        </div>
      </div>
      <p className="border-t border-solid border-disable px-5 py-2 text-[0.6875rem] text-text/45 xsm:px-4">
        Chỉ tính người đã đăng nhập; khách chưa đăng nhập không được đếm.
      </p>
    </Panel>
  );
}

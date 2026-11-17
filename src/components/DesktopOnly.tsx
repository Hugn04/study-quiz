"use client";

import { faDesktop } from "@fortawesome/free-solid-svg-icons";
import { faCompass, faFolderOpen } from "@fortawesome/free-regular-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";

import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";

const QUERY = "(max-width: 639.98px)"; // = variant `xsm` trong globals.css

function subscribe(cb: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

/**
 * Trình soạn đề không hỗ trợ mobile. Server chưa biết kích thước màn hình (snapshot `null`)
 * → chờ client rồi mới quyết định, để editor không mount (fetch, ẩn header…) trên mobile.
 */
export default function DesktopOnly({ children }: { children: ReactNode }) {
  const isMobile = useSyncExternalStore<boolean | null>(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => null,
  );

  if (isMobile === null) {
    return (
      <div className="flex w-full justify-center py-10">
        <Loading />
      </div>
    );
  }
  if (!isMobile) return children;

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-10">
      <div className="flex max-w-[22rem] flex-col items-center text-center animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
        <div className="relative mb-6 flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-primary/5" />
          <span className="absolute inset-3 rounded-full bg-primary/10" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-primary shadow-[0_8px_20px_-6px_rgba(0,0,0,0.15)]">
            <FontAwesomeIcon className="text-xl" icon={faDesktop} />
          </span>
        </div>

        <h1 className="text-lg font-semibold">Chưa hỗ trợ trên điện thoại</h1>
        <p className="mt-2 text-sm leading-relaxed text-text/60">
          Tạo và chỉnh sửa đề thi cần màn hình rộng để soạn nội dung. Vui lòng
          mở trang này trên máy tính hoặc máy tính bảng.
        </p>

        <div className="mt-6 flex w-full flex-col gap-2">
          <Link
            href={ROUTES.myExams}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-white transition-[filter] hover:brightness-95"
          >
            <FontAwesomeIcon className="text-sm" icon={faFolderOpen} />
            <span className="text-sm font-semibold text-white">
              Đề thi của tôi
            </span>
          </Link>
          <Link
            href={ROUTES.exams}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-solid border-disable bg-surface text-text transition-colors hover:bg-theme"
          >
            <FontAwesomeIcon className="text-sm" icon={faCompass} />
            <span className="text-sm font-semibold">Khám phá đề thi</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

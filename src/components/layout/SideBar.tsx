"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowUpRightFromSquare,
  faCircleQuestion,
  faClipboardQuestion,
  faHeart,
  faHome,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";

type SideBarItem = { title: string; icon: IconDefinition; to: string };

const MENUS: SideBarItem[] = [
  { title: "Trang chủ", icon: faHome, to: ROUTES.home },
  { title: "Đề thi", icon: faClipboardQuestion, to: ROUTES.exam },
  { title: "Đề thi của tôi", icon: faCircleQuestion, to: ROUTES.myExam },
  { title: "Đề thi yêu thích", icon: faHeart, to: ROUTES.favorite },
];

const SCHOOL_URL = "https://hubt.edu.vn/";

type SideBarProps = { stateSideBar: boolean; sideBarMini?: boolean };

function SideBarWithPath(props: SideBarProps) {
  const pathname = usePathname();
  return <SideBarView {...props} pathname={pathname} />;
}

/** usePathname() là dữ liệu động → bọc Suspense; fallback = sidebar chưa đánh dấu mục active. */
export default function SideBar(props: SideBarProps) {
  return (
    <Suspense fallback={<SideBarView {...props} pathname={null} />}>
      <SideBarWithPath {...props} />
    </Suspense>
  );
}

function SideBarView({
  stateSideBar,
  sideBarMini,
  pathname,
}: SideBarProps & { pathname: string | null }) {
  const hide = sideBarMini && !stateSideBar;

  const transition =
    "transition-[transform,background-color,width]! duration-500 ease-in-out";

  // Ở chế độ thu gọn: ẩn chữ, chỉ hiện lại khi hover vào sidebar.
  const titleClass = cn(
    "truncate transition-opacity duration-300",
    hide && "opacity-0 group-hover/sb:opacity-100",
  );

  const itemClass =
    "flex h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors duration-200";

  return (
    <div
      className={cn(
        "relative z-10 h-full w-[17.5rem]",
        transition,
        hide && "w-[4.375rem]",
        "xsm:pointer-events-none xsm:fixed xsm:w-0",
      )}
    >
      <aside
        className={cn(
          "group/sb pointer-events-auto absolute flex h-full w-[17.5rem] flex-col overflow-hidden border-r border-solid border-disable bg-surface px-3 py-4 text-text",
          transition,
          hide && "w-[4.375rem] hover:w-[17.5rem] hover:shadow-app",
          "xsm:fixed xsm:w-[17.5rem] xsm:-translate-x-[17.5rem]",
          stateSideBar && "xsm:translate-x-0",
        )}
      >
        <nav className="flex flex-col gap-1">
          {MENUS.map((item) => {
            const active = item.to === pathname;
            return (
              <Link
                key={item.to}
                href={item.to}
                title={hide ? item.title : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  itemClass,
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-text/80 hover:bg-theme hover:text-text",
                )}
              >
                <FontAwesomeIcon
                  className="w-4 shrink-0 text-[0.8125rem]"
                  icon={item.icon}
                />
                <span className={titleClass}>{item.title}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-1 border-t border-solid border-disable pt-3">
          <a
            href={SCHOOL_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={hide ? "Trang chủ của trường" : undefined}
            className={cn(
              itemClass,
              "text-text/70 hover:bg-theme hover:text-text",
            )}
          >
            <FontAwesomeIcon
              className="w-4 shrink-0 text-[0.6875rem]"
              icon={faArrowUpRightFromSquare}
            />
            <span className={titleClass}>Trang chủ của trường</span>
          </a>
          <p
            className={cn(
              "px-3 pt-1 text-[0.625rem] whitespace-nowrap text-text/50",
              titleClass,
            )}
          >
            © 2024 - 2025 Hugn
          </p>
        </div>
      </aside>
    </div>
  );
}

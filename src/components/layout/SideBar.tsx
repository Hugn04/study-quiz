"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowUpRightFromSquare,
  faCircleCheck,
  faCircleQuestion,
  faGear,
  faClipboardQuestion,
  faHeart,
  faHome,
  faUserShield,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";

import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { isStaff } from "@/utils/roleController";

type SideBarItem = { title: string; icon: IconDefinition; to: string };

const MENUS: SideBarItem[] = [
  { title: "Trang chủ", icon: faHome, to: ROUTES.home },
  { title: "Đề thi", icon: faClipboardQuestion, to: ROUTES.exams },
  { title: "Đề thi của tôi", icon: faCircleQuestion, to: ROUTES.myExams },
  { title: "Đề thi yêu thích", icon: faHeart, to: ROUTES.favorites },
  { title: "Đề thi đã làm", icon: faCircleCheck, to: ROUTES.doneExams },
  { title: "Cài đặt", icon: faGear, to: ROUTES.settings },
];

/** Chỉ quản trị viên / quản lý thấy. */
const ADMIN_MENU: SideBarItem = {
  title: "Trang quản trị",
  icon: faUserShield,
  to: ROUTES.admin,
};

const SCHOOL_URL = "https://hubt.edu.vn/";

type SideBarProps = {
  stateSideBar: boolean;
  sideBarMini?: boolean;
  /** Mobile: đóng drawer (chạm lớp phủ / bấm vào một mục). */
  onClose?: () => void;
};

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
  onClose,
  pathname,
}: SideBarProps & { pathname: string | null }) {
  const hide = sideBarMini && !stateSideBar;
  const { user } = useAuth();
  const menus = isStaff(user?.role) ? [...MENUS, ADMIN_MENU] : MENUS;

  useEffect(() => {
    if (!stateSideBar || !onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stateSideBar, onClose]);

  const transition =
    "transition-[translate,background-color,width,box-shadow]! duration-500 ease-in-out";

  // Ở chế độ thu gọn: ẩn chữ, chỉ hiện lại khi hover vào sidebar.
  const titleClass = cn(
    "truncate transition-opacity duration-300",
    hide && "opacity-0 group-hover/sb:opacity-100",
  );

  const itemClass =
    "flex h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors duration-200 xsm:h-11 xsm:text-sm";

  // Mobile: các mục trượt vào lần lượt sau khi drawer mở.
  const itemEnter = cn(
    "xsm:transition-[opacity,translate,background-color,color] xsm:duration-300 xsm:ease-out",
    stateSideBar
      ? "xsm:translate-x-0 xsm:opacity-100"
      : "xsm:-translate-x-3 xsm:opacity-0",
  );
  const itemDelay = (index: number) =>
    stateSideBar ? { transitionDelay: `${80 + index * 40}ms` } : undefined;

  return (
    <>
      {/* Lớp phủ mobile: mờ dần khi mở, chạm để đóng. Nằm dưới header (--z-header). */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-x-0 top-(--header-bottom) bottom-0 z-(--z-sidebar-backdrop) hidden bg-black/40 transition-opacity duration-300 xsm:block",
          stateSideBar ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <div
        className={cn(
          // Desktop: dính dưới header, cao bằng phần màn hình còn lại (trang cuộn bằng body).
          "sticky top-(--header-bottom) z-(--z-sidebar) h-[calc(100dvh-var(--header-bottom))] w-[17.5rem] shrink-0 self-start",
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
            // Mobile: drawer nằm dưới header (--header-bottom, tính cả thanh thông báo), chừa vùng an toàn đáy màn hình.
            "xsm:fixed xsm:top-(--header-bottom) xsm:bottom-0 xsm:h-auto xsm:w-[17.5rem] xsm:-translate-x-full xsm:pb-[max(1rem,env(safe-area-inset-bottom))] xsm:duration-300 xsm:ease-[cubic-bezier(0.32,0.72,0,1)]",
            stateSideBar
              ? "xsm:translate-x-0 xsm:shadow-[0.5rem_0_2rem_-0.5rem_rgb(0_0_0/0.25)]"
              : "xsm:invisible xsm:transition-[translate,visibility]!",
          )}
        >
          <nav className="flex flex-col gap-1 xsm:overflow-y-auto">
            {menus.map((item, index) => {
              const active = item.to === pathname;
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  title={hide ? item.title : undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={onClose}
                  style={itemDelay(index)}
                  className={cn(
                    itemClass,
                    itemEnter,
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

          <div
            style={itemDelay(menus.length)}
            className={cn(
              "mt-auto flex flex-col gap-1 border-t border-solid border-disable pt-3",
              itemEnter,
            )}
          >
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
                "px-3 pt-1 text-[0.625rem] whitespace-nowrap text-text/50 xsm:text-xs",
                titleClass,
              )}
            >
              © 2024 - 2025 Hugn
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

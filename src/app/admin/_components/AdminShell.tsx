"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowLeft,
  faChartLine,
  faChartPie,
  faClipboardCheck,
  faClockRotateLeft,
  faCloudArrowDown,
  faFileLines,
  faFlag,
  faGlobe,
  faLayerGroup,
  faPalette,
  faScrewdriverWrench,
  faShieldHalved,
  faUsersGear,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import Avatar from "@/components/Avatar";
import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  getMessageRole,
  isAdministrator,
  isStaff,
} from "@/utils/roleController";

type NavItem = {
  href: string;
  label: string;
  icon: IconDefinition;
  /** Chỉ administrator thấy. */
  administratorOnly?: boolean;
  /** Khớp chính xác đường dẫn (trang tổng quan). */
  exact?: boolean;
  /** Hiện số báo lỗi đang mở / số đề chờ duyệt. */
  badge?: "reports" | "reviews";
};

/** Báo cho menu tải lại số báo lỗi (sau khi xử lý ở trang Báo lỗi). */
export const REPORTS_CHANGED_EVENT = "admin:reports-changed";
/** Báo cho menu tải lại số đề chờ duyệt (sau khi duyệt / từ chối). */
export const REVIEWS_CHANGED_EVENT = "admin:reviews-changed";

const NAV: NavItem[] = [
  { href: ROUTES.admin, label: "Tổng quan", icon: faChartPie, exact: true },
  { href: ROUTES.adminExams, label: "Đề thi", icon: faFileLines },
  {
    href: ROUTES.adminApprovals,
    label: "Duyệt đề",
    icon: faClipboardCheck,
    badge: "reviews",
  },
  {
    href: ROUTES.adminUsers,
    label: "Người dùng",
    icon: faUsersGear,
  },
  {
    href: ROUTES.adminReports,
    label: "Báo lỗi",
    icon: faFlag,
    badge: "reports",
  },
  { href: ROUTES.adminAnalytics, label: "Thống kê", icon: faChartLine },
  { href: ROUTES.adminSectors, label: "Ngành học", icon: faLayerGroup },
  {
    href: ROUTES.adminSettings,
    label: "Giao diện",
    icon: faPalette,
    administratorOnly: true,
  },
  {
    href: ROUTES.adminSite,
    label: "Thông tin site",
    icon: faGlobe,
    administratorOnly: true,
  },
  {
    href: ROUTES.adminImport,
    label: "Lấy đề",
    icon: faCloudArrowDown,
    administratorOnly: true,
  },
  {
    href: ROUTES.adminTools,
    label: "Công cụ",
    icon: faScrewdriverWrench,
  },
  {
    href: ROUTES.adminLogs,
    label: "Nhật ký",
    icon: faClockRotateLeft,
    administratorOnly: true,
  },
];

const noopSubscribe = () => () => {};

function NoPermission() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-text">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-2xl text-rose-500">
        <FontAwesomeIcon icon={faShieldHalved} />
      </span>
      <h1 className="text-xl font-bold">
        Bạn không có quyền vào trang quản trị
      </h1>
      <p className="max-w-[28rem] text-sm text-text/60">
        Trang này dành cho Quản trị viên và Quản lý. Liên hệ quản trị viên nếu
        bạn cần được cấp quyền.
      </p>
      <Link
        href={ROUTES.home}
        className="mt-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
      >
        Về trang chủ
      </Link>
    </div>
  );
}

/**
 * Khung trang quản trị: thanh điều hướng (trái; mobile: tab ngang trên cùng) + nội dung
 * cuộn riêng. Chặn người không phải administrator / manager (API vẫn tự kiểm tra quyền).
 */
export default function AdminShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  // user nằm trong localStorage → chỉ biết sau khi mount.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const staff = isStaff(user?.role);
  const [openReports, setOpenReports] = useState(0);
  const [pendingReviews, setPendingReviews] = useState(0);
  useEffect(() => {
    if (!staff) return;
    let cancelled = false;
    const load = () =>
      request
        .get<{ open: number }>("admin/reports/count")
        .then(({ data }) => !cancelled && setOpenReports(data.open))
        .catch(() => {});
    const loadReviews = () =>
      request
        .get<{ pending: number }>("admin/examples/review-count")
        .then(({ data }) => !cancelled && setPendingReviews(data.pending))
        .catch(() => {});
    load();
    loadReviews();
    window.addEventListener(REPORTS_CHANGED_EVENT, load);
    window.addEventListener(REVIEWS_CHANGED_EVENT, loadReviews);
    return () => {
      cancelled = true;
      window.removeEventListener(REPORTS_CHANGED_EVENT, load);
      window.removeEventListener(REVIEWS_CHANGED_EVENT, loadReviews);
    };
  }, [staff, pathname]);

  if (!mounted) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loading />
      </div>
    );
  }
  if (!staff) return <NoPermission />;

  const nav = NAV.filter(
    (item) => !item.administratorOnly || isAdministrator(user?.role),
  );
  const active = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <div
      className="flex w-full flex-1 bg-theme text-text xsm:flex-col"
      // Không có header của app → phần tử sticky bám ngay dưới thanh thông báo.
      style={
        { "--sticky-top": "var(--announce-h, 0px)" } as React.CSSProperties
      }
    >
      {/* ---------- Thanh điều hướng ---------- */}
      <aside className="sticky top-[var(--announce-h,0px)] flex h-[calc(100dvh-var(--announce-h,0px))] w-[15rem] shrink-0 flex-col self-start overflow-y-auto border-r border-solid border-disable bg-surface xsm:static xsm:h-auto xsm:w-full xsm:border-r-0 xsm:border-b">
        <div className="flex items-center gap-3 px-5 pt-6 pb-5 xsm:px-4 xsm:pt-4 xsm:pb-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-amber-500 text-white shadow-[0_0.5rem_1.25rem_color-mix(in_srgb,var(--primary)_35%,transparent)]">
            <FontAwesomeIcon icon={faShieldHalved} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold">Trang quản trị</p>
            <p className="truncate text-xs text-text/50">HUBTQUIZ</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 xsm:flex-none xsm:flex-row xsm:overflow-x-auto xsm:px-3 xsm:pb-3">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors xsm:shrink-0 xsm:px-3.5 xsm:py-2",
                active(item)
                  ? "bg-primary/12 text-primary"
                  : "text-text/70 hover:bg-theme hover:text-text",
              )}
            >
              <FontAwesomeIcon icon={item.icon} className="w-4 text-sm" />
              <span className="text-sm">{item.label}</span>
              {item.badge === "reports" && openReports > 0 && (
                <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[0.6875rem] leading-none font-bold text-white tabular-nums xsm:ml-0">
                  {openReports > 99 ? "99+" : openReports}
                </span>
              )}
              {item.badge === "reviews" && pendingReviews > 0 && (
                <span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-[0.6875rem] leading-none font-bold text-white tabular-nums xsm:ml-0">
                  {pendingReviews > 99 ? "99+" : pendingReviews}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="border-t border-solid border-disable p-4 xsm:hidden">
          <div className="flex items-center gap-3">
            <Avatar url={user?.avatar ?? ""} size={36} framed />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-primary">
                {getMessageRole(user?.role)}
              </p>
            </div>
          </div>
          <Link
            href={ROUTES.home}
            className="mt-4 flex items-center gap-2 text-xs text-text/55 hover:text-primary"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
            <span className="text-xs">Về trang web</span>
          </Link>
        </div>
      </aside>

      {/* ---------- Nội dung ---------- */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[72rem] px-8 py-7 xsm:px-3 xsm:py-4">
          {children}
        </div>
      </main>
    </div>
  );
}

"use client";

import type { IconProp } from "@fortawesome/fontawesome-svg-core";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import {
  faCircleUser,
  faSquarePlus,
} from "@fortawesome/free-regular-svg-icons";
import {
  faBars,
  faChevronDown,
  faCircleCheck,
  faCircleInfo,
  faGear,
  faHeart,
  faPlus,
  faLock,
  faRightFromBracket,
  faUserPlus,
  faUserTie,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import ENV from "@/configs/env";
import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { cn } from "@/lib/utils";
import {
  getMessageRole,
  hasAvatarFrame,
  isStaff,
} from "@/utils/roleController";

import Snow from "./Snow";

type HeaderProps = {
  /** Hiện menu điều hướng trên header (PC). Mặc định bật — PC không còn sidebar. */
  navBar?: boolean;
  onToggleSideBar?: () => void;
};

/**
 * Bản cũ gọi auth(false) mỗi lần Header mount (mỗi trang) → đồng bộ user với server.
 * Tách riêng + bọc Suspense vì usePathname() là dữ liệu động (Cache Components).
 */
function AuthSync() {
  const { auth } = useAuth();
  const pathname = usePathname();
  useEffect(() => {
    auth(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
}

type NavChild = {
  title: string;
  to: string;
  icon: IconProp;
};
type NavItem = { title: string; to: string; children?: NavChild[] };

/**
 * Menu điều hướng PC (thay cho sidebar). Mục có `children` → dropdown.
 * Mục cha tự là link tới trang chính → không lặp lại trang đó trong menu con.
 */
const NAV_ITEMS: NavItem[] = [
  { title: "Trang chủ", to: ROUTES.home },
  {
    title: "Đề thi",
    to: ROUTES.exams,
    children: [
      {
        title: "Đề thi đã làm",
        to: ROUTES.doneExams,
        icon: faCircleCheck,
      },
      {
        title: "Đề thi yêu thích",
        to: ROUTES.favorites,
        icon: faHeart,
      },
    ],
  },
  {
    title: "Đề thi của tôi",
    to: ROUTES.myExams,
    children: [
      {
        title: "Tạo đề mới",
        to: ROUTES.createExam,
        icon: faPlus,
      },
    ],
  },
];

const isActive = (pathname: string | undefined, to: string) =>
  pathname !== undefined &&
  (to === ROUTES.home
    ? pathname === to
    : pathname === to || pathname.startsWith(`${to}/`));

const navTriggerClass = (active: boolean) =>
  cn(
    "flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.9375rem] font-medium transition-colors",
    active
      ? "bg-primary/10 font-semibold text-primary"
      : "text-text/65 hover:bg-theme hover:text-text group-hover/nav:bg-theme group-hover/nav:text-text",
  );

/** Hiện / ẩn dropdown (menu + mũi nhọn) khi rê chuột hoặc focus vào mục cha. */
const DROPDOWN_ANIM =
  "invisible translate-y-1 opacity-0 transition-[opacity,translate,visibility] duration-150 ease-out group-focus-within/nav:visible group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100 group-hover/nav:visible group-hover/nav:translate-y-0 group-hover/nav:opacity-100";

/** Bỏ focus sau khi chọn → dropdown (mở bằng :focus-within) đóng lại. */
const blurActive = () => (document.activeElement as HTMLElement | null)?.blur();

function NavLinks({ pathname }: { pathname?: string }) {
  return (
    <nav className="flex items-center gap-1" aria-label="Điều hướng chính">
      {NAV_ITEMS.map((item) => {
        if (!item.children) {
          return (
            <Link
              key={item.to}
              href={item.to}
              className={navTriggerClass(isActive(pathname, item.to))}
            >
              {item.title}
            </Link>
          );
        }
        const active =
          isActive(pathname, item.to) ||
          item.children.some((c) => isActive(pathname, c.to));
        return (
          // Dropdown mở khi rê chuột (hoặc focus bằng bàn phím) vào mục cha.
          <div key={item.to} className="group/nav relative flex items-center">
            {/* Mục cha là link → bấm vào trang chính của mục; mũi tên chỉ là dấu hiệu có menu con. */}
            <Link
              href={item.to}
              onClick={blurActive}
              aria-haspopup="menu"
              className={navTriggerClass(active)}
            >
              {item.title}
              <FontAwesomeIcon
                icon={faChevronDown}
                aria-hidden
                className={cn(
                  "text-[0.625rem] transition-transform duration-200 group-focus-within/nav:rotate-180 group-hover/nav:rotate-180",
                  !active && "text-text/50",
                )}
              />
            </Link>
            {/* Mũi nhọn chỉ vào giữa mục cha (đặt theo mục cha vì menu căn trái, rộng hơn mục cha). */}
            <span
              aria-hidden
              className={cn(
                DROPDOWN_ANIM,
                "absolute top-[calc(100%+0.75rem-0.3125rem)] left-1/2 z-[calc(var(--z-popover)+1)] h-2.5 w-2.5 -translate-x-1/2 rotate-45 rounded-tl-[2px] border-t border-l border-solid border-disable bg-surface",
              )}
            />
            {/* pt-3: cầu nối vô hình giữa nút và menu → rê chuột xuống không bị đóng. */}
            <div
              className={cn(
                DROPDOWN_ANIM,
                "absolute top-full left-0 z-(--z-popover) pt-3",
              )}
            >
              <div
                role="menu"
                className="flex min-w-[12rem] flex-col rounded-xl border border-solid border-disable bg-surface p-1 shadow-[0_0.75rem_1.75rem_-0.75rem_rgb(15_23_42/0.2)] dark:shadow-[0_0.75rem_1.75rem_-0.5rem_rgb(0_0_0/0.6)]"
              >
                {item.children.map((child) => {
                  const current = isActive(pathname, child.to);
                  return (
                    <Link
                      key={child.to}
                      href={child.to}
                      role="menuitem"
                      onClick={blurActive}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm whitespace-nowrap transition-colors",
                        current
                          ? "bg-primary/8 font-medium text-primary"
                          : "text-text/80 hover:bg-theme hover:text-text",
                      )}
                    >
                      <FontAwesomeIcon
                        icon={child.icon}
                        aria-hidden
                        className={cn(
                          "w-4 text-[0.8125rem]",
                          current ? "text-primary" : "text-text/45",
                        )}
                      />
                      {child.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

/** usePathname() là dữ liệu động → bọc Suspense, fallback là nav chưa đánh dấu active. */
function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

type AccountMenuItem = {
  title: string;
  icon: IconProp;
  to?: string;
  onClick?: () => void;
  danger?: boolean;
};

function AccountMenuRow({
  item,
  onSelect,
}: {
  item: AccountMenuItem;
  onSelect: () => void;
}) {
  const className = cn(
    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-text transition-colors hover:bg-theme xsm:py-3",
    item.danger && "text-[#e5484d] hover:bg-[#e5484d]/10",
  );
  const content = (
    <>
      <span
        className={cn(
          "flex-center h-7 w-7 flex-none rounded-md bg-theme text-text/70",
          item.danger && "bg-[#e5484d]/10 text-[#e5484d]",
        )}
      >
        <FontAwesomeIcon icon={item.icon} className="text-[0.8125rem]" />
      </span>
      <span className="text-sm">{item.title}</span>
    </>
  );
  const handleClick = () => {
    onSelect();
    item.onClick?.();
  };

  if (item.to) {
    return (
      <Link href={item.to} onClick={handleClick} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={handleClick} className={className}>
      {content}
    </button>
  );
}

const noopSubscribe = () => () => {};

/** Nút "Tạo đề thi" — ẩn khi đang ở trang tạo / sửa đề (trang đó đã có nút lưu riêng). */
function CreateExamButton() {
  const pathname = usePathname();
  const inEditor =
    pathname === ROUTES.createExam ||
    (pathname.startsWith(`${ROUTES.myExams}/`) && pathname.endsWith("/edit"));
  if (inEditor) return null;
  return (
    <Button
      to={ROUTES.createExam}
      className="rounded-full xsm:hidden!"
      leftIcon={faSquarePlus}
      variant="primary"
    >
      Tạo đề thi
    </Button>
  );
}

/** Cuộn quá đoạn này mới bắt đầu ẩn header (đầu trang luôn hiện). */
const HIDE_AFTER = 120;
/** Phải cuộn liền một đoạn ít nhất chừng này mới đổi trạng thái → tránh giật khi rung tay. */
const SCROLL_DELTA = 8;

/**
 * Header ẩn khi cuộn xuống, hiện lại khi cuộn lên: đặt / bỏ `data-header-hidden` trên <html>
 * (globals.css lo chuyển động cho header và các phần sticky). `pinned` = luôn hiện
 * (đang mở menu tài khoản).
 */
function useHideOnScroll(pinned: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    if (pinned) {
      root.removeAttribute("data-header-hidden");
      return;
    }
    let lastY = window.scrollY;
    // Việc rất nhẹ (so sánh số + đặt thuộc tính khi đổi) → xử lý thẳng trong sự kiện cuộn.
    const onScroll = () => {
      const y = window.scrollY;
      if (y < HIDE_AFTER) {
        root.removeAttribute("data-header-hidden");
        lastY = y;
        return;
      }
      if (Math.abs(y - lastY) < SCROLL_DELTA) return;
      root.toggleAttribute("data-header-hidden", y > lastY);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-header-hidden");
    };
  }, [pinned]);
}

export default function Header({
  navBar = true,
  onToggleSideBar,
}: HeaderProps) {
  const { images: siteImages } = useSiteSettings();
  const [open, setOpen] = useState(false);
  useHideOnScroll(open);
  // Bật / tắt ở trang Cài đặt.
  const [snow] = useLocalStorage<boolean>("snow", true);
  const { user, logout } = useAuth();
  // User nằm ở localStorage → server chưa biết. Chưa hydrate thì để trống khu vực tài khoản
  // thay vì hiện nhầm nút "Đăng nhập" rồi mới đổi.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const accountMenus: AccountMenuItem[] = [
    // administrator / manager mới thấy trang quản trị.
    ...(isStaff(user?.role)
      ? [{ title: "Trang quản trị", icon: faUserTie, to: ROUTES.admin }]
      : []),
    {
      title: "Thông tin tài khoản",
      icon: faCircleInfo,
      to: ROUTES.profile("this"),
    },
    { title: "Đổi mật khẩu", icon: faLock, to: ROUTES.changePassword },
    { title: "Cài đặt", icon: faGear, to: ROUTES.settings },
  ];
  const closeMenu = () => setOpen(false);

  return (
    <>
      {/* Tuyết nằm NGOÀI header: header có `translate` (ẩn khi cuộn) nên phần tử fixed bên
          trong bị giới hạn trong khung header → tuyết chỉ rơi trong dải header. */}
      {snow && <Snow />}
      <header
        data-app-header
        className="sticky top-[var(--announce-h,0px)] z-(--z-header) flex h-(--header-h) w-full flex-none items-center justify-between border-b border-solid border-disable/70 bg-surface px-6 lg:px-[max(1.5rem,calc((100%-var(--page-max)-2rem)/2))] xsm:px-3"
      >
        <Suspense fallback={null}>
          <AuthSync />
        </Suspense>

        <div className="flex h-full min-w-0 items-center gap-2 xsm:gap-1">
          <Button
            className="hidden! xsm:flex! [&_*]:text-xl"
            onClick={onToggleSideBar}
            icon={faBars}
            aria-label="Mở menu"
          />
          <Link
            href={ROUTES.home}
            className="flex min-w-0 items-center gap-2 xsm:gap-1.5"
          >
            <Image
              src={siteImages.logo}
              alt="Logo"
              width={96}
              height={96}
              className="h-10 w-10 shrink-0 xsm:h-9 xsm:w-9"
              preload
            />
            {/* Logo không phải tiêu đề trang: h1 dành cho nội dung chính của từng trang. */}
            <span className="truncate text-[1.375rem] font-extrabold tracking-tight xsm:text-lg">
              {ENV.APP_NAME}
            </span>
          </Link>
        </div>

        {/* Menu chính căn giữa header. */}
        {navBar && (
          <div className="absolute-x-center xsm:hidden">
            <Suspense fallback={<NavLinks />}>
              <ActiveNavLinks />
            </Suspense>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 select-none xsm:gap-1.5">
          {!mounted ? null : user ? (
            <>
              {user.can_create_exams !== false && (
                // usePathname() là dữ liệu động → Suspense (Cache Components).
                <Suspense fallback={null}>
                  <CreateExamButton />
                </Suspense>
              )}

              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Menu tài khoản"
                    className={cn(
                      "ml-1 flex cursor-pointer items-center gap-2.5 rounded-full border border-solid border-transparent py-1 pr-3 pl-1 text-text transition-colors hover:border-disable hover:bg-theme xsm:pr-1",
                      open && "border-disable bg-theme",
                    )}
                  >
                    <Avatar
                      url={user.avatar}
                      framed={hasAvatarFrame(user.role)}
                      size={36}
                    />
                    <div className="flex flex-col items-start xsm:hidden">
                      <span className="max-w-[10rem] truncate text-sm leading-tight font-semibold">
                        {user.name}
                      </span>
                      <span className="text-xs leading-tight text-text/60">
                        {getMessageRole(user.role)}
                      </span>
                    </div>
                    <FontAwesomeIcon
                      icon={faChevronDown}
                      className={cn(
                        "text-[0.625rem] text-text/60 transition-transform xsm:hidden",
                        open && "rotate-180",
                      )}
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  sideOffset={8}
                  collisionPadding={12}
                  className="w-[16.25rem] rounded-xl border border-solid border-disable bg-surface p-1.5 text-text shadow-app xsm:w-[15rem]"
                >
                  <div className="flex items-center gap-3 rounded-lg bg-theme p-3">
                    <Avatar
                      url={user.avatar}
                      framed={hasAvatarFrame(user.role)}
                      size={44}
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold">
                        {user.name}
                      </span>
                      <span className="truncate text-xs text-text/60">
                        {user.email}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-col">
                    {accountMenus.map((item) => (
                      <AccountMenuRow
                        key={item.title}
                        item={item}
                        onSelect={closeMenu}
                      />
                    ))}
                  </div>

                  <div className="my-1.5 h-px bg-disable" />

                  <AccountMenuRow
                    item={{
                      title: "Đăng xuất",
                      icon: faRightFromBracket,
                      onClick: logout,
                      danger: true,
                    }}
                    onSelect={closeMenu}
                  />
                </PopoverContent>
              </Popover>
            </>
          ) : (
            <>
              {/* Khách: lối vào Cài đặt (đã đăng nhập thì nằm trong menu tài khoản). */}
              <Link
                href={ROUTES.settings}
                aria-label="Cài đặt"
                title="Cài đặt"
                className="flex-center h-9 w-9 rounded-full text-text/60 transition-colors hover:bg-theme hover:text-text xsm:hidden"
              >
                <FontAwesomeIcon icon={faGear} className="text-[0.9375rem]" />
              </Link>
              <Button
                className="rounded-full xsm:hidden!"
                to={ROUTES.register}
                leftIcon={faUserPlus}
                variant="outline"
              >
                Đăng ký
              </Button>
              <Button
                className="rounded-full xsm:px-3 xsm:[&_.btn-icon]:hidden xsm:[&_.btn-title]:text-sm [.app-btn+&]:ml-0"
                to={ROUTES.login}
                leftIcon={faCircleUser}
                variant="primary"
              >
                Đăng nhập
              </Button>
            </>
          )}
        </div>
      </header>
    </>
  );
}

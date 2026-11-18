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
  faCircleInfo,
  faLock,
  faMoon,
  faRightFromBracket,
  faSnowflake,
  faSun,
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
  navBar?: boolean;
  onToggleSideBar?: () => void;
};

/** Đổi theme sáng/tối: class `dark` trên <html> + lưu localStorage (đọc lại ở ThemeScript). */
function toggleTheme() {
  const isDark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme-dark", JSON.stringify(isDark));
  } catch {
    /* ignore */
  }
}

/** Theo dõi class `dark` trên <html> để đổi icon mặt trời / mặt trăng. */
function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function useIsDark() {
  return useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}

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

const NAV_LINKS = [
  { title: "Trang chủ", to: ROUTES.home },
  { title: "Đề thi", to: ROUTES.exams },
  { title: "Đề thi của tôi", to: ROUTES.myExams },
];

function NavLinks({ pathname }: { pathname?: string }) {
  return (
    <nav className="flex items-center gap-1">
      {NAV_LINKS.map((link) => {
        const active =
          pathname !== undefined &&
          (link.to === ROUTES.home
            ? pathname === link.to
            : pathname.startsWith(link.to));
        return (
          <Link
            key={link.to}
            href={link.to}
            className={cn(
              "relative rounded-lg px-3.5 py-2 text-[0.9375rem] font-medium text-text/75 transition-colors hover:bg-theme hover:text-text",
              active &&
                "text-primary after:absolute after:inset-x-3.5 after:-bottom-2.5 after:h-0.5 after:rounded-full after:bg-primary hover:bg-transparent hover:text-primary",
            )}
          >
            {link.title}
          </Link>
        );
      })}
    </nav>
  );
}

/** usePathname() là dữ liệu động → bọc Suspense, fallback là nav chưa đánh dấu active. */
function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function IconToggle({
  icon,
  label,
  active,
  onClick,
}: {
  icon: IconProp;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex-center h-9 w-9 cursor-pointer rounded-full border border-solid border-disable text-text/70 transition-colors hover:border-primary hover:text-primary",
        active && "border-primary/40 bg-primary/10 text-primary",
      )}
    >
      <FontAwesomeIcon icon={icon} className="text-[0.9375rem]" />
    </button>
  );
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

export default function Header({ navBar, onToggleSideBar }: HeaderProps) {
  const { images: siteImages } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [snow, setSnow] = useLocalStorage<boolean>("snow", true);
  const isDark = useIsDark();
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
  ];
  const closeMenu = () => setOpen(false);

  return (
    <header
      data-app-header
      className="sticky top-[var(--announce-h,0px)] z-(--z-header) flex h-(--header-h) w-full flex-none items-center justify-between border-b border-solid border-disable bg-surface px-6 xsm:px-3"
    >
      <Suspense fallback={null}>
        <AuthSync />
      </Suspense>
      {snow && <Snow />}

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
          <span className="truncate text-2xl font-bold tracking-tight xsm:text-lg">
            {ENV.APP_NAME}
          </span>
        </Link>
      </div>

      {navBar && (
        <div className="absolute-x-center xsm:hidden">
          <Suspense fallback={<NavLinks />}>
            <ActiveNavLinks />
          </Suspense>
        </div>
      )}

      <div className="flex shrink-0 items-center gap-2 select-none xsm:gap-1.5">
        <IconToggle
          icon={isDark ? faSun : faMoon}
          label={isDark ? "Chuyển nền sáng" : "Chuyển nền tối"}
          onClick={toggleTheme}
        />
        <IconToggle
          icon={faSnowflake}
          label={snow ? "Tắt tuyết" : "Bật tuyết"}
          active={snow}
          onClick={() => setSnow((data) => !data)}
        />

        <div className="mx-2 h-6 w-px bg-disable xsm:hidden" />

        {!mounted ? null : user ? (
          <>
            {user.can_create_exams !== false && (
              <Button
                to={ROUTES.createExam}
                className="rounded-full xsm:hidden!"
                leftIcon={faSquarePlus}
                variant="primary"
              >
                Tạo đề thi
              </Button>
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
  );
}

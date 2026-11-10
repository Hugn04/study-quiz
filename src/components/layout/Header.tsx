"use client";

import {
  faCircleUser,
  faSquarePlus,
} from "@fortawesome/free-regular-svg-icons";
import {
  faBars,
  faCircleHalfStroke,
  faCircleInfo,
  faEllipsisVertical,
  faLock,
  faRightFromBracket,
  faSnowflake,
  faUserPlus,
  faUserTie,
} from "@fortawesome/free-solid-svg-icons";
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
import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { cn } from "@/lib/utils";
import { getMessageRole } from "@/utils/roleController";

import NavList, { type MenuItem } from "./NavList";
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

const noopSubscribe = () => () => {};

export default function Header({ navBar, onToggleSideBar }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [snow, setSnow] = useLocalStorage<boolean>("snow", true);
  const { user, logout } = useAuth();
  // User nằm ở localStorage → server chưa biết. Chưa hydrate thì để trống khu vực tài khoản
  // thay vì hiện nhầm nút "Đăng nhập" rồi mới đổi.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const baseMenus: MenuItem[] = [
    ...(user?.role === "admin"
      ? [
          {
            title: "Trang quản trị",
            icon: faUserTie,
            event: { to: ROUTES.admin },
          },
        ]
      : []),
    {
      title: "Chuyển nền",
      icon: faCircleHalfStroke,
      event: { onClick: toggleTheme },
    },
    {
      title: "Bật tắt tuyết",
      icon: faSnowflake,
      event: { onClick: () => setSnow((data) => !data) },
    },
    {
      title: "Thông tin tài khoản",
      icon: faCircleInfo,
      event: { to: ROUTES.profile("this") },
    },
    {
      title: "Đổi mật khẩu",
      icon: faLock,
      event: { to: ROUTES.changePassword },
    },
    {
      title: "Đăng xuất",
      icon: faRightFromBracket,
      event: { onClick: logout },
    },
  ];
  // Đóng menu sau khi chọn.
  const menus: MenuItem[] = baseMenus.map((item) => ({
    ...item,
    event: {
      ...item.event,
      onClick: () => {
        setOpen(false);
        item.event?.onClick?.();
      },
    },
  }));

  return (
    <header
      data-app-header
      className="z-100 flex h-[4.375rem] w-full flex-none items-center justify-between border-b border-solid border-disable bg-surface px-5 xsm:px-[0.3125rem]"
    >
      <Suspense fallback={null}>
        <AuthSync />
      </Suspense>
      {snow && <Snow />}
      <div className="flex h-full min-w-[16.25rem] items-center justify-center p-2.5 xsm:min-w-[14.375rem] xsm:px-[0.3125rem]">
        <Button
          className="hidden! xsm:flex! [&_*]:text-[1.875rem]"
          onClick={onToggleSideBar}
          size="large"
          icon={faBars}
          aria-label="Mở menu"
        />
        <Image
          src={IMAGES.logo}
          alt="Logo"
          width={112}
          height={112}
          className="h-14 w-14"
          preload
        />
        <Link href={ROUTES.home}>
          <h1 className="pl-[0.3125rem] text-[2rem] font-semibold xsm:text-2xl">
            {ENV.APP_NAME}
          </h1>
        </Link>
      </div>

      <div className="flex items-center select-none">
        {navBar && (
          <div className="mr-4 flex border-r border-solid border-black/12 pr-4 hover:text-primary xsm:hidden">
            <Button className="text-primary" variant="white" to={ROUTES.home}>
              Trang chủ
            </Button>
            <Button variant="white" to={ROUTES.exam}>
              Đề thi
            </Button>
            <Button to={ROUTES.myExam} variant="white">
              Đề thi của tôi
            </Button>
          </div>
        )}
        {!mounted ? null : user ? (
          <>
            <Button
              to={ROUTES.createExample}
              className="xsm:hidden!"
              leftIcon={faSquarePlus}
              variant="primary"
            >
              Tạo đề thi
            </Button>

            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <div className="ml-4 flex cursor-pointer text-text">
                  <Avatar
                    url={user.avatar}
                    frameUrl={user.role === "admin" ? IMAGES.frame : ""}
                    size={40}
                  />
                  <div className="flex flex-col pl-4 xsm:hidden">
                    <h3 className="max-w-[11.25rem] truncate font-semibold">
                      {user.name}
                    </h3>
                    <h3 className="text-sm leading-normal font-normal">
                      {getMessageRole(user.role)}
                    </h3>
                  </div>
                  <Button
                    className="ml-[0.3125rem] flex h-10 w-10 justify-center rounded-full text-center"
                    leftIcon={faEllipsisVertical}
                    aria-label="Menu tài khoản"
                  />
                </div>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={2}
                className="w-[14.375rem] rounded bg-surface py-2 text-text shadow-app"
              >
                <NavList menus={menus} />
              </PopoverContent>
            </Popover>
          </>
        ) : (
          <>
            <Button
              className="xsm:hidden!"
              to={ROUTES.register}
              leftIcon={faUserPlus}
              variant="primary"
            >
              Đăng ký
            </Button>
            <Button
              className={cn(
                "xsm:mx-1 xsm:px-2 xsm:py-1 xsm:[&_div]:hidden xsm:[&_span]:m-0",
              )}
              to={ROUTES.login}
              leftIcon={faCircleUser}
              variant="primary"
            >
              Đăng Nhập
            </Button>
          </>
        )}
      </div>
    </header>
  );
}

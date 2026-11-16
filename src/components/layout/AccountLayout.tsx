"use client";

import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import ENV from "@/configs/env";
import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";
import safeNext from "@/utils/safeNext";

const FEATURES = [
  "Kho đề thi trắc nghiệm phân theo từng ngành",
  "Tự tạo đề từ file Word, chia sẻ cho bạn bè",
  "Chấm điểm tức thì, xem lại đáp án chi tiết",
];

/**
 * Layout trang tài khoản (đăng nhập, đăng ký, xác thực, đổi mật khẩu).
 * Đã đăng nhập mà vào trang khác "Đổi mật khẩu" → về `?next=` (nếu có) hoặc trang chủ.
 *
 * Mỗi khối con trực tiếp `div` của `children` được đệm `px-4 pt-4`
 * (thay cho `.content > div` bản cũ).
 */
export default function AccountLayout({ children }: { children: ReactNode }) {
  const { images: siteImages } = useSiteSettings();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (user && pathname !== ROUTES.changePassword) {
      // Đã đăng nhập → về trang đang dở (?next=, vd đề vừa bấm "Bắt đầu thi") hoặc trang chủ.
      router.replace(safeNext() ?? ROUTES.home);
    }
  }, [pathname, router, user]);

  return (
    <div className="relative flex-1 overflow-auto bg-theme text-text">
      {/* Nền trang trí: hai đốm màu cam mờ. */}
      <div
        aria-hidden
        className="pointer-events-none fixed -top-40 -left-40 h-[32rem] w-[32rem] rounded-full bg-primary/20 blur-[7rem]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed -right-32 -bottom-48 h-[28rem] w-[28rem] rounded-full bg-primary/15 blur-[7rem]"
      />

      <div className="relative mx-auto flex min-h-full w-full max-w-[72rem] items-center justify-between gap-16 px-10 py-12 xsm:flex-col xsm:justify-start xsm:gap-6 xsm:px-4 xsm:py-8">
        <section className="flex max-w-[34rem] flex-col gap-6 xsm:items-center xsm:gap-3 xsm:text-center">
          <Link
            href={ROUTES.home}
            className="flex w-fit items-center gap-3 hover:opacity-90"
          >
            <Image
              className="h-12 w-12 xsm:h-10 xsm:w-10"
              src={siteImages.logo}
              alt="logo"
              width={96}
              height={96}
              preload
            />
            <span className="text-[1.75rem] font-bold tracking-tight xsm:text-2xl">
              {ENV.APP_NAME}
            </span>
          </Link>

          <p className="text-[2.5rem] leading-[1.2] font-bold tracking-tight xsm:text-xl xsm:leading-snug xsm:font-semibold">
            Ôn thi trắc nghiệm <span className="text-primary">hiệu quả</span>,
            đạt điểm số cao.
          </p>

          <p className="text-base leading-relaxed text-text/70 xsm:hidden">
            Luyện đề mọi lúc mọi nơi, theo dõi tiến độ và cùng bạn bè chinh phục
            các kỳ thi.
          </p>

          <ul className="flex flex-col gap-3 xsm:hidden">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <FontAwesomeIcon
                  className="text-base text-primary"
                  icon={faCircleCheck}
                />
                <span className="text-sm text-text/80">{feature}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="w-[26rem] shrink-0 rounded-2xl border border-solid border-disable bg-surface pt-2.5 pb-6 shadow-account xsm:w-full [&_hr]:mx-4 [&_hr]:my-5 [&>div]:px-4 [&>div]:pt-4">
          {children}
        </div>
      </div>
    </div>
  );
}

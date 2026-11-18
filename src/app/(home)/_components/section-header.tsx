import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import type { ReactNode } from "react";

import Reveal from "@/components/Reveal";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";

/** Khung chung cho các section trang chủ: căn giữa, giới hạn bề rộng. */
export function HomeSection({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("px-6 py-16 xsm:px-4 xsm:py-10", className)}>
      <div className="mx-auto w-full max-w-(--page-max)">{children}</div>
    </section>
  );
}

/** Tiêu đề section: nhãn nhỏ + tiêu đề + mô tả, link "Xem tất cả" bên phải. */
export default function SectionHeader({
  icon,
  eyebrow,
  title,
  description,
  href,
  linkLabel = "Xem tất cả",
}: {
  icon?: IconDefinition;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Reveal>
      <div className="mb-8 flex items-end justify-between gap-6 xsm:mb-5 xsm:flex-col xsm:items-start xsm:gap-2">
        <div className="min-w-0">
          {eyebrow && (
            <span className="mb-2 inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
              {icon && <FontAwesomeIcon icon={icon} className="text-xs" />}
              {eyebrow}
            </span>
          )}
          <h2 className="text-[2rem] leading-tight font-bold text-text xsm:text-2xl">
            {title}
          </h2>
          {description && (
            <p className="mt-2 max-w-[40rem] text-base text-text/60 xsm:text-sm">
              {description}
            </p>
          )}
        </div>
        {href && (
          <Link
            href={href}
            className="group flex shrink-0 items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            {linkLabel}
            <FontAwesomeIcon
              icon={faArrowRight}
              className="text-xs transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        )}
      </div>
    </Reveal>
  );
}

/** API lỗi / tắt: báo nhẹ thay vì làm mất cả section (lần tải sau tự thử lại). */
export function LoadError({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-disable bg-surface/60 px-5 py-6 text-text xsm:flex-col xsm:items-start">
      <p className="text-sm text-text/65">
        Chưa tải được {label}. Vui lòng tải lại trang sau ít phút.
      </p>
      <Link
        href={ROUTES.exams}
        className="shrink-0 text-sm font-semibold text-primary hover:underline"
      >
        Xem danh sách đề
      </Link>
    </div>
  );
}

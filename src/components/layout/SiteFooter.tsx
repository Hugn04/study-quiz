import {
  faFacebookF,
  faTiktok,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import {
  faArrowRight,
  faEnvelope,
  faFileLines,
  faHeart,
  faPenToSquare,
  faCircleQuestion,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { resolveSiteImages } from "@/configs/siteImages";
import ROUTES from "@/configs/routes";
import { SITE } from "@/configs/seo";
import { getSiteStats } from "@/services/home";
import { getSiteSettings } from "@/services/settings";

import FloatingActions from "./FloatingActions";

const DEFAULT_ABOUT =
  "Nền tảng ôn thi trắc nghiệm miễn phí cho sinh viên Đại học Kinh doanh và Công nghệ Hà Nội: làm đề theo ngành, chấm điểm ngay, xem giải thích và ôn lại câu sai.";

const EXPLORE = [
  { label: "Tất cả đề thi", href: ROUTES.exams },
  { label: "Đề mới nhất", href: `${ROUTES.exams}?sort=newest` },
  { label: "Tạo đề thi", href: ROUTES.createExam },
];

const PERSONAL = [
  { label: "Đề thi của tôi", href: ROUTES.myExams },
  { label: "Đề yêu thích", href: ROUTES.favorites },
  { label: "Trang cá nhân", href: ROUTES.profile("this") },
  { label: "Đổi mật khẩu", href: ROUTES.changePassword },
];

const nf = new Intl.NumberFormat("vi-VN");

function Column({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h3 className="text-xs font-semibold tracking-[0.12em] text-white/45 uppercase">
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5 xsm:mt-3 xsm:space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="group inline-flex items-center gap-1.5 text-sm text-white/70 transition-colors hover:text-white"
            >
              <span className="text-sm">{link.label}</span>
              <FontAwesomeIcon
                icon={faArrowRight}
                className="-translate-x-1 text-[0.625rem] text-primary opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Footer dùng chung mọi trang (trừ trang quản trị): giới thiệu, liên kết, thống kê, mạng xã hội.
 * Server component (dữ liệu `'use cache'`) → render ở các file layout.tsx của từng nhóm route.
 */
export default async function SiteFooter() {
  const [settings, stats] = await Promise.all([
    getSiteSettings(),
    getSiteStats(),
  ]);
  const { logo } = resolveSiteImages(settings);
  const name = settings.site_name || SITE.name;
  const sectors = (stats?.sectors ?? [])
    .filter((s) => s.examples_count > 0)
    .slice(0, 5)
    .map((s) => ({ label: s.name, href: `${ROUTES.exams}?sector=${s.slug}` }));

  const socials = [
    { href: settings.facebook_url, icon: faFacebookF, label: "Facebook" },
    { href: settings.youtube_url, icon: faYoutube, label: "YouTube" },
    { href: settings.tiktok_url, icon: faTiktok, label: "TikTok" },
  ].filter((s) => s.href);

  const figures = stats
    ? [
        { icon: faFileLines, value: stats.examples, label: "đề thi" },
        { icon: faCircleQuestion, value: stats.questions, label: "câu hỏi" },
        { icon: faPenToSquare, value: stats.attempts, label: "lượt thi" },
      ]
    : [];

  return (
    <>
      {/* Nút nổi góc phải (liên hệ, lên đầu trang) — đi cùng footer nên có ở mọi trang có
        footer. usePathname() bên trong là dữ liệu động → Suspense (Cache Components). */}
      <Suspense fallback={null}>
        <FloatingActions />
      </Suspense>
      {/* mt: chừa khoảng thở giữa nội dung trang và footer (mọi trang dùng chung). */}
      <footer className="relative mt-16 overflow-hidden bg-[#111827] text-white xsm:mt-10">
        {/* Viền màu chủ đạo + quầng sáng mờ */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary via-amber-400 to-primary"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -left-32 h-96 w-96 rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-48 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-(--page-max) px-6 pt-16 pb-10 xsm:px-5 xsm:pt-10 xsm:pb-8">
          <div className="grid grid-cols-[2fr_1fr_1fr_1.1fr] gap-12 xsm:grid-cols-2 xsm:gap-x-6 xsm:gap-y-8">
            {/* ---------- Giới thiệu ---------- */}
            <div className="xsm:col-span-2">
              <Link
                href={ROUTES.home}
                className="inline-flex items-center gap-3 text-white"
                aria-label={`${name} – Trang chủ`}
              >
                <Image
                  className="h-11 w-11 rounded-xl"
                  src={logo}
                  alt=""
                  width={96}
                  height={96}
                />
                <span className="text-2xl font-extrabold tracking-tight text-white">
                  {name}
                </span>
              </Link>
              <p className="mt-4 max-w-[26rem] text-sm leading-relaxed text-white/65">
                {settings.site_description || DEFAULT_ABOUT}
              </p>

              {figures.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {figures.map((f) => (
                    <li
                      key={f.label}
                      className="flex items-center gap-2 rounded-full border border-solid border-white/10 bg-white/5 px-3 py-1.5"
                    >
                      <FontAwesomeIcon
                        icon={f.icon}
                        className="text-xs text-primary"
                      />
                      <span className="text-sm font-semibold tabular-nums">
                        {nf.format(f.value)}
                      </span>
                      <span className="text-xs text-white/55">{f.label}</span>
                    </li>
                  ))}
                </ul>
              )}

              {(socials.length > 0 || settings.contact_email) && (
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.href!}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      title={s.label}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-solid border-white/10 bg-white/5 text-white/75 transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-white"
                    >
                      <FontAwesomeIcon icon={s.icon} className="text-sm" />
                    </a>
                  ))}
                  {settings.contact_email && (
                    <a
                      href={`mailto:${settings.contact_email}`}
                      className="flex h-10 items-center gap-2 rounded-xl border border-solid border-white/10 bg-white/5 px-3.5 text-white/75 transition-colors hover:border-primary hover:text-white"
                    >
                      <FontAwesomeIcon icon={faEnvelope} className="text-sm" />
                      <span className="text-sm">{settings.contact_email}</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* ---------- Liên kết ---------- */}
            <Column title="Khám phá" links={EXPLORE} />
            <Column title="Cá nhân" links={PERSONAL} />
            {sectors.length > 0 && (
              <div className="xsm:col-span-2">
                <Column title="Ngành học" links={sectors} />
              </div>
            )}
          </div>

          {/* ---------- Bản quyền ---------- */}
          <div className="mt-14 flex items-center justify-between gap-4 border-t border-solid border-white/10 pt-6 xsm:mt-10 xsm:flex-col xsm:items-start xsm:gap-2 xsm:pb-[env(safe-area-inset-bottom)]">
            <p className="text-xs text-white/45">
              © 2026 {name}. Bảo lưu mọi quyền.
            </p>
            <p className="flex items-center gap-1.5 text-xs text-white/45">
              <span className="text-xs">Làm với</span>
              <FontAwesomeIcon
                icon={faHeart}
                className="text-xs text-rose-500"
              />
              <span className="text-xs">dành cho sinh viên HUBT</span>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

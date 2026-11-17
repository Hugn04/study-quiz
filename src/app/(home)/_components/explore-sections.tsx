import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowRight,
  faBolt,
  faBookOpen,
  faBriefcase,
  faBuildingColumns,
  faCalculator,
  faCar,
  faChartLine,
  faCity,
  faClockRotateLeft,
  faCoins,
  faCompassDrafting,
  faCouch,
  faFolderOpen,
  faGears,
  faGlobe,
  faHelmetSafety,
  faLandmark,
  faLanguage,
  faLaptopCode,
  faLayerGroup,
  faLeaf,
  faPalette,
  faPenNib,
  faPills,
  faPlaneDeparture,
  faScaleBalanced,
  faSeedling,
  faStethoscope,
  faTooth,
  faTrophy,
  faUserNurse,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import Reveal from "@/components/Reveal";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";
import { getLatestExams, getSiteStats } from "@/services/home";

import LatestGrid from "./latest-grid";
import SectionHeader, { HomeSection, LoadError } from "./section-header";

const SECTOR_ICONS: Record<string, IconDefinition> = {
  "dai-cuong": faBookOpen,
  "quan-tri-kinh-doanh": faBriefcase,
  "kinh-doanh-quoc-te": faGlobe,
  "ngan-hang": faBuildingColumns,
  "tai-chinh": faCoins,
  "ke-toan": faCalculator,
  "kinh-te": faChartLine,
  "luat-kinh-te": faScaleBalanced,
  "quan-ly-nha-nuoc": faLandmark,
  "quan-tri-dich-vu-du-lich-va-lu-hanh": faPlaneDeparture,
  "quan-ly-tai-nguyen-va-moi-truong": faSeedling,
  "cong-nghe-ky-thuat-moi-truong": faLeaf,
  "ngon-ngu-anh": faLanguage,
  "ngon-ngu-nga": faLanguage,
  "ngon-ngu-trung": faLanguage,
  "cong-nghe-thong-tin": faLaptopCode,
  "cong-nghe-ky-thuat-dien-dien-tu": faBolt,
  "cong-nghe-ky-thuat-co-dien-tu": faGears,
  "cong-nghe-ky-thuat-o-to": faCar,
  "kien-truc": faCompassDrafting,
  "ky-thuat-xay-dung": faHelmetSafety,
  "quan-ly-do-thi-va-cong-trinh": faCity,
  "thiet-ke-do-hoa": faPalette,
  "thiet-ke-noi-that": faCouch,
  "y-khoa": faStethoscope,
  "duoc-hoc": faPills,
  "dieu-duong": faUserNurse,
  "rang-ham-mat": faTooth,
};

const TILE_TONES = [
  "bg-orange-500/12 text-orange-500",
  "bg-sky-500/12 text-sky-500",
  "bg-emerald-500/12 text-emerald-500",
  "bg-violet-500/12 text-violet-500",
  "bg-rose-500/12 text-rose-500",
  "bg-amber-500/12 text-amber-500",
];

/* ---------------- Khám phá theo ngành ---------------- */

export async function SectorsSection() {
  const stats = await getSiteStats();
  const sectors = stats?.sectors ?? [];
  if (stats && sectors.length === 0) return null;
  // Ưu tiên ngành đã có đề; vẫn hiện đủ 8 ô cho cân lưới.
  const shown = sectors.slice(0, 8);

  return (
    <HomeSection className="bg-surface">
      <SectionHeader
        icon={faLayerGroup}
        eyebrow="Ngân hàng đề"
        title="Khám phá theo ngành học"
        description={
          stats
            ? `${stats.examples} đề thi với ${stats.questions} câu hỏi, chia theo từng ngành của trường.`
            : "Đề thi chia theo từng ngành của trường."
        }
        href={ROUTES.exams}
      />
      {!stats && <LoadError label="danh sách ngành" />}
      <div className="grid grid-cols-4 gap-4 xsm:grid-cols-2 xsm:gap-3">
        {shown.map((sector, i) => (
          <Reveal key={sector.slug} delay={i * 60} from="scale">
            <Link
              href={`${ROUTES.exams}?sector=${sector.slug}`}
              className="group flex h-full items-center gap-4 rounded-2xl border border-solid border-disable bg-surface p-4 text-text transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_0.75rem_2rem_rgba(0,0,0,0.08)] xsm:gap-2.5 xsm:rounded-xl xsm:p-3"
            >
              <span
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 xsm:h-9 xsm:w-9 xsm:rounded-lg xsm:text-sm",
                  TILE_TONES[i % TILE_TONES.length],
                )}
              >
                <FontAwesomeIcon
                  icon={SECTOR_ICONS[sector.slug] ?? faFolderOpen}
                />
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 block font-semibold group-hover:text-primary xsm:text-sm xsm:leading-snug">
                  {sector.name}
                </span>
                <span className="block text-sm text-text/55 xsm:text-xs">
                  {sector.examples_count > 0
                    ? `${sector.examples_count} đề thi`
                    : "Sắp có đề"}
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </HomeSection>
  );
}

/* ---------------- Đề mới cập nhật ---------------- */

export async function LatestSection() {
  const res = await getLatestExams(8);
  const items = res?.data ?? [];
  if (res && items.length === 0) return null;

  return (
    <HomeSection>
      <SectionHeader
        icon={faSeedling}
        eyebrow="Mới cập nhật"
        title="Đề thi mới nhất"
        description="Các đề vừa được thêm vào hệ thống — cập nhật theo chương trình học mới."
        href={`${ROUTES.exams}?sort=newest`}
      />
      {res ? <LatestGrid items={items} /> : <LoadError label="đề mới" />}
    </HomeSection>
  );
}

/* ---------------- Tính năng ---------------- */

const FEATURES = [
  {
    icon: faLayerGroup,
    title: "Nhiều dạng câu hỏi",
    text: "Một đáp án, nhiều đáp án, đúng / sai, điền từ, sắp xếp, ghép cặp — sát với đề thi thật.",
  },
  {
    icon: faBolt,
    title: "Chấm & giải thích tức thì",
    text: "Biết đúng sai ngay sau mỗi câu, kèm giải thích để hiểu vì sao.",
  },
  {
    icon: faClockRotateLeft,
    title: "Làm lại câu sai",
    text: "Ôn riêng những câu còn sai cho tới khi thuộc, không tốn thời gian làm lại cả đề.",
  },
  {
    icon: faTrophy,
    title: "Bảng xếp hạng",
    text: "So điểm với các bạn cùng ôn, theo dõi tiến bộ qua từng lượt làm bài.",
  },
  {
    icon: faPenNib,
    title: "Tự tạo đề bằng văn bản",
    text: "Dán nội dung đề theo cú pháp đơn giản là có ngay đề thi để chia sẻ với lớp.",
  },
  {
    icon: faBuildingColumns,
    title: "Dành cho sinh viên HUBT",
    text: "Đề theo từng ngành của Đại học Kinh doanh và Công nghệ Hà Nội.",
  },
];

export function FeaturesSection() {
  return (
    <HomeSection className="bg-surface">
      <SectionHeader
        icon={faBolt}
        eyebrow="Vì sao chọn chúng tôi"
        title="Ôn tập thông minh hơn, không chỉ làm nhiều hơn"
      />
      <div className="grid grid-cols-3 gap-5 xsm:grid-cols-1 xsm:gap-2.5">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={(i % 3) * 100}>
            <div className="group h-full rounded-2xl border border-solid border-disable bg-theme/40 p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_1rem_2.5rem_rgba(0,0,0,0.08)] xsm:grid xsm:grid-cols-[2.5rem_minmax(0,1fr)] xsm:gap-x-3 xsm:rounded-xl xsm:p-4">
              <span
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:animate-wiggle xsm:row-span-2 xsm:h-10 xsm:w-10 xsm:text-sm",
                  TILE_TONES[i % TILE_TONES.length],
                )}
              >
                <FontAwesomeIcon icon={f.icon} />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-text xsm:mt-0 xsm:text-base">
                {f.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text/65 xsm:mt-0.5">
                {f.text}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </HomeSection>
  );
}

/* ---------------- Kêu gọi hành động ---------------- */

export function CtaSection() {
  return (
    <HomeSection className="pb-20">
      <Reveal from="scale">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary to-amber-500 px-12 py-12 text-white xsm:px-6 xsm:py-8">
          <div
            aria-hidden
            className="absolute -top-16 -right-16 h-64 w-64 animate-drift rounded-full bg-white/15"
          />
          <div
            aria-hidden
            className="absolute -bottom-20 left-1/3 h-48 w-48 animate-drift rounded-full bg-white/10 [animation-delay:-7s]"
          />
          <div className="relative flex items-center justify-between gap-8 xsm:flex-col xsm:items-start xsm:gap-5">
            <div>
              <h2 className="text-[2rem] leading-tight font-bold xsm:text-2xl">
                Sẵn sàng cho kỳ thi sắp tới?
              </h2>
              <p className="mt-2 text-white/85">
                Chọn một đề và bắt đầu ngay — chỉ mất vài phút mỗi ngày.
              </p>
            </div>
            <div className="flex shrink-0 gap-3 xsm:w-full xsm:flex-col">
              <Link
                href={ROUTES.exams}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-primary shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)] transition-transform hover:-translate-y-0.5"
              >
                Vào làm đề
                <FontAwesomeIcon
                  icon={faArrowRight}
                  className="text-sm transition-transform group-hover:translate-x-1"
                />
              </Link>
              <Link
                href={ROUTES.createExam}
                className="inline-flex h-12 items-center justify-center rounded-full border border-solid border-white/60 px-7 font-semibold text-white transition-colors hover:bg-white/15"
              >
                Tạo đề của bạn
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </HomeSection>
  );
}

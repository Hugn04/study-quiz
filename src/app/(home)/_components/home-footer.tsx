import Image from "next/image";
import Link from "next/link";

import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";

const LINKS = [
  { label: "Đề thi", href: ROUTES.exam },
  { label: "Đề thi của tôi", href: ROUTES.myExam },
  { label: "Tạo đề thi", href: ROUTES.createExample },
  { label: "Đề yêu thích", href: ROUTES.favorite },
];

export default function HomeFooter() {
  return (
    <footer className="bg-[#1f2937] px-6 py-10 text-white xsm:px-4 xsm:pt-8 xsm:pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-[75rem] items-start justify-between gap-10 xsm:flex-col xsm:gap-6">
        <div className="max-w-[28rem]">
          <Image
            className="h-12 w-auto"
            src={IMAGES.logo}
            alt="HUBT Logo"
            width={500}
            height={500}
          />
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Nền tảng ôn thi trắc nghiệm cho sinh viên Đại học Kinh doanh và Công
            nghệ Hà Nội.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-white/75 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mx-auto mt-8 w-full max-w-[75rem] border-t border-solid border-white/10 pt-6 text-xs text-white/50">
        © 2026 Hugn. All rights reserved.
      </p>
    </footer>
  );
}

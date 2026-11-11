import Image from "next/image";

import Button from "@/components/Button";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";

import LoginButton from "./login-button";

const STATS = [
  { number: "10,000+", label: "Câu hỏi" },
  // { number: "5,000+", label: "Học viên" },
  { number: "95%", label: "Tỷ lệ đỗ" },
  // { number: "24/7", label: "Hỗ trợ" },
];

const DECORATION_LOGO =
  "https://th.bing.com/th/id/R.9819eaace9a5844542a4880ada1be306?rik=jNn%2bsGdTJl%2fg1Q&pid=ImgRaw&r=0";
const DECORATION_IMAGE =
  "https://img.pikbest.com/png-images/20191110/beautiful-cartoon-christmas-tree-gif_2515368.png!bw700";

// Keyframe `float` của SCSS cũ (globals.css chưa có) → hoist bằng <style> của React 19.
const FLOAT_KEYFRAMES =
  "@keyframes home-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.25rem)}}";

const decorationClass =
  "w-[18.75rem] animate-[home-float_6s_ease-in-out_infinite] xsm:hidden";

const actionBtnBase =
  "inline-flex rounded-[3.125rem] px-10 py-4 text-base font-semibold transition-all duration-300 ease-[ease] hover:-translate-y-0.5 xsm:w-full xsm:justify-center";

export default function Hero() {
  return (
    <section className="relative flex items-center justify-between overflow-hidden px-5 py-10 xsm:px-4 xsm:pt-15 xsm:pb-20">
      <style href="home-keyframes" precedence="default">
        {FLOAT_KEYFRAMES}
      </style>

      <div className={decorationClass}>
        <Image
          className="h-auto w-full"
          src={DECORATION_LOGO}
          alt=""
          width={300}
          height={300}
          unoptimized
        />
      </div>

      <div className="relative z-2 max-w-[56.25rem] min-w-0 animate-in text-center duration-1000 ease-out fade-in slide-in-from-bottom-7.5">
        <div className="mb-7.5 inline-flex items-center gap-2 rounded-[3.125rem] border border-white/30 bg-theme px-6 py-2.5 text-sm font-medium text-text backdrop-blur-[0.625rem]">
          <span className="text-xl">🎓</span>
          <span>Nền tảng ôn thi hàng đầu</span>
        </div>

        <h1 className="mb-6 text-[4rem] leading-[1.2] font-extrabold text-text [text-shadow:0_0.25rem_1.25rem_rgba(0,0,0,0.3)] xsm:text-[1.75rem]">
          Chinh phục kỳ thi,
          <br />
          <span className="bg-linear-to-r from-[#fbbf24] to-[#f59e0b] bg-clip-text text-transparent">
            vững bước cùng HUBT
          </span>
        </h1>

        <p className="mx-auto mb-10 max-w-[43.75rem] text-lg leading-[1.8] text-text xsm:mb-8 xsm:text-base xsm:leading-relaxed">
          Ôn luyện hiệu quả với ngân hàng câu hỏi đa dạng, giải thích chi tiết.
          Nền tảng của chúng tôi là bước đệm vững chắc giúp bạn tự tin đạt điểm
          cao và sẵn sàng cho môi trường học tập thực tiễn tại Đại học Kinh
          doanh và Công nghệ Hà Nội.
        </p>

        <div className="mb-15 flex flex-wrap justify-center gap-4 xsm:mb-10 xsm:w-full xsm:flex-col xsm:gap-3">
          <Button
            to={ROUTES.exam}
            className={cn(
              actionBtnBase,
              "gap-3 border-none bg-primary text-on-primary shadow-[0_0.625rem_1.875rem_rgba(245,158,11,0.4)] hover:shadow-[0_0.9375rem_2.5rem_rgba(245,158,11,0.5)] active:translate-y-0",
            )}
          >
            <span>Bắt đầu ôn luyện ngay</span>
            <span className="text-xl">→</span>
          </Button>
          <LoginButton
            className={cn(
              actionBtnBase,
              "items-center border-2 border-solid border-white/30 bg-theme text-text backdrop-blur-[0.625rem] hover:border-white/50 hover:bg-white/30",
            )}
          />
        </div>

        <div className="mx-auto flex max-w-[50rem] items-center justify-center gap-10 border-t border-white/20 pt-10 xsm:gap-8 xsm:pt-8">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="mb-2 text-[2.25rem] font-bold text-[red]">
                {stat.number}
              </div>
              <div className="text-sm tracking-[0.0625rem] text-text uppercase">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={decorationClass}>
        <Image
          className="h-auto w-[25rem] max-w-none"
          src={DECORATION_IMAGE}
          alt="Decoration"
          width={400}
          height={400}
          unoptimized
        />
      </div>
    </section>
  );
}

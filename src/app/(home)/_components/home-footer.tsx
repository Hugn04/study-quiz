import Image from "next/image";

import IMAGES from "@/configs/images";

export default function HomeFooter() {
  return (
    <footer className="bg-[#1f2937] px-5 py-10 text-white xsm:px-4 xsm:pt-8 xsm:pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-[75rem] flex-wrap items-center gap-10 xsm:flex-col xsm:gap-4 xsm:text-center">
        <div>
          <Image
            className="h-15 w-auto"
            src={IMAGES.logo}
            alt="HUBT Logo"
            width={500}
            height={500}
          />
        </div>
        <div className="flex-1">
          <p className="mb-2 leading-[1.6] text-white/80 xsm:text-[0.9375rem]">
            Giáng Sinh – mùa lễ hội an lành, sum họp bên ánh đèn lung linh và
            giai điệu rộn ràng của những bản nhạc mừng mùa đông.
          </p>
          <p className="mb-2 text-sm leading-[1.6] text-white/60">
            © 2025 Hugn. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

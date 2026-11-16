import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import { NO_INDEX } from "@/configs/seo";

export const metadata: Metadata = {
  title: "Không tìm thấy trang",
  robots: NO_INDEX,
};

export default function NotFound() {
  return (
    <div className="h-dvh w-full">
      <div className="mx-auto h-full bg-white p-[6.25rem] text-center xsm:px-4 xsm:pt-[4.375rem] xsm:pb-2.5">
        <Image
          className="inline-block h-auto w-[31.4375rem] xsm:w-[70%]"
          src={IMAGES.notFound404}
          alt="404"
          width={503}
          height={363}
          loading="eager"
        />
        <br />
        <h1 className="text-center text-base leading-[130%] font-bold text-[#3498db] xsm:text-sm">
          Không tìm thấy trang bạn đang tìm kiếm.
          <br /> Có thể là do URL không chính xác hoặc không khả dụng.
        </h1>
        <br />
        <Link
          className="rounded-[0.1875rem] bg-[#3498db] px-5 py-2.5 text-center font-bold text-white hover:text-[#ff0] xsm:inline-block xsm:px-6 xsm:py-3"
          href={ROUTES.home}
        >
          Quay về trang chủ
        </Link>
      </div>
    </div>
  );
}

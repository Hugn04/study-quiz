"use client";

import Image from "next/image";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import FallbackImage from "@/components/FallbackImage";
import { cn } from "@/lib/utils";

type AvatarProps = {
  url?: string | null;
  /** Kích thước theo px thiết kế (1600px) — tự quy đổi sang rem. */
  size?: number;
  /** Có khung (quản trị viên / quản lý) — ảnh khung do administrator đặt trong Giao diện. */
  framed?: boolean;
  /** Viền màu nền quanh ảnh (mặc định có). Tắt khi nơi dùng tự vẽ vòng viền bên ngoài. */
  bordered?: boolean;
  className?: string;
};

export default function Avatar({
  url,
  size = 36,
  framed = false,
  bordered = true,
  className,
}: AvatarProps) {
  const { images: siteImages } = useSiteSettings();
  const rem = `${size / 16}rem`;
  const frameUrl = framed ? siteImages.avatarFrame : "";
  return (
    <div
      className={cn(
        "relative flex flex-none items-center justify-center",
        className,
      )}
      style={{ width: rem, height: rem }}
    >
      {frameUrl && (
        <Image
          className="pointer-events-none absolute top-0 left-0 z-1 h-full w-full"
          src={frameUrl}
          alt="Khung"
          width={size * 2}
          height={size * 2}
        />
      )}
      {/* Link avatar hỏng (host chết, 404) → tự về ảnh mặc định. */}
      <FallbackImage
        className={cn(
          "h-full w-full rounded-full object-cover",
          bordered && "border-[3px] border-solid border-surface",
          frameUrl && "h-4/5 w-4/5 border-none",
        )}
        src={url}
        fallback={siteImages.defaultAvatar}
        alt="Avatar"
        width={size * 2}
        height={size * 2}
      />
    </div>
  );
}

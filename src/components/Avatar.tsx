import Image from "next/image";

import IMAGES from "@/configs/images";
import { cn } from "@/lib/utils";

type AvatarProps = {
  url?: string | null;
  /** Kích thước theo px thiết kế (1600px) — tự quy đổi sang rem. */
  size?: number;
  frameUrl?: string;
  className?: string;
};

export default function Avatar({
  url,
  size = 36,
  frameUrl = "",
  className,
}: AvatarProps) {
  const rem = `${size / 16}rem`;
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
      <Image
        className={cn(
          "h-full w-full rounded-full border-[3px] border-solid border-surface object-cover",
          frameUrl && "h-4/5 w-4/5 border-none",
        )}
        src={url || IMAGES.defaultAvatar}
        alt="Avatar"
        width={size * 2}
        height={size * 2}
        // Ảnh từ API (có thể là host nội bộ) → không qua optimizer.
        unoptimized={!!url}
      />
    </div>
  );
}

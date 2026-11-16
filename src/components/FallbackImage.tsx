"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type FallbackImageProps = Omit<ImageProps, "src"> & {
  /** Link ảnh (có thể rỗng / hỏng). */
  src?: string | null;
  /** Ảnh mặc định khi không có link hoặc link không tải được (404, host chết...). */
  fallback: string;
};

/**
 * next/image tự đổi sang ảnh mặc định khi ảnh gốc lỗi → không bao giờ hiện ô ảnh vỡ.
 * Ảnh ngoài (link tuyệt đối) không qua bộ tối ưu của Next; ảnh mặc định (local) thì có.
 */
export default function FallbackImage({
  src,
  fallback,
  alt,
  unoptimized,
  ...rest
}: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const useFallback = !src || failedSrc === src;
  const finalSrc = useFallback ? fallback : src;

  return (
    <Image
      {...rest}
      alt={alt}
      src={finalSrc}
      unoptimized={
        useFallback ? false : (unoptimized ?? /^https?:\/\//.test(finalSrc))
      }
      onError={() => {
        if (src && !useFallback) setFailedSrc(src);
      }}
    />
  );
}

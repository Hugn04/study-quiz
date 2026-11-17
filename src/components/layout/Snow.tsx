"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Chỉ chạy trên trình duyệt (canvas) → tắt SSR + tách bundle.
const Snowfall = dynamic(() => import("react-snowfall"), { ssr: false });

const SNOW_IMAGE =
  "https://png.pngtree.com/png-clipart/20230531/original/pngtree-illustration-of-snowflakes-png-image_9174384.png";

export default function Snow() {
  const [images, setImages] = useState<HTMLImageElement[]>([]);

  useEffect(() => {
    const img = new window.Image();
    img.src = SNOW_IMAGE;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImages([img]);
  }, []);

  if (images.length === 0) return null;
  return (
    <Snowfall
      radius={[5, 20]}
      images={images}
      style={{
        zIndex: "var(--z-decor)",
        position: "fixed",
        pointerEvents: "none",
      }}
      snowflakeCount={30}
    />
  );
}

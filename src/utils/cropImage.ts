export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/**
 * Cắt vùng `area` (px của ảnh gốc) ra File mới, thu nhỏ nếu cạnh dài vượt `maxSize`.
 * `src` phải cùng origin hoặc là data URL (canvas không đọc được ảnh khác origin).
 */
export default async function cropImage(
  src: string,
  area: CropArea,
  fileName: string,
  maxSize = 1600,
): Promise<File> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxSize / Math.max(area.width, area.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D không khả dụng");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.9),
  );
  if (!blob) throw new Error("Không cắt được ảnh");
  return new File([blob], fileName.replace(/\.\w+$/, "") + ".jpg", {
    type: "image/jpeg",
  });
}

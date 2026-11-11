"use client";

import { faImage } from "@fortawesome/free-regular-svg-icons";
import {
  faArrowsRotate,
  faCloudArrowUp,
  faMagnifyingGlassMinus,
  faMagnifyingGlassPlus,
  faTrashCan,
  faUpDownLeftRight,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Area, CropperProps, Point } from "react-easy-crop";

import request from "@/fetches/request";
import { cn } from "@/lib/utils";
import cropImage from "@/utils/cropImage";

// Chỉ tải thư viện cắt ảnh khi người dùng đã chọn ảnh mới.
// Cropper là class component có defaultProps → dynamic() không suy ra được prop nào tuỳ chọn.
type CropperPublicProps = Partial<CropperProps> &
  Pick<CropperProps, "crop" | "zoom" | "onCropChange">;
const Cropper = dynamic<CropperPublicProps>(
  () =>
    import("react-easy-crop").then(
      (mod) =>
        mod.default as unknown as React.ComponentType<CropperPublicProps>,
    ),
  { ssr: false },
);

interface DropImageProps {
  url?: string;
  /** Bo góc của khung được kế thừa cho ảnh xem trước (vd `rounded-full` cho avatar). */
  className?: string;
  style?: React.CSSProperties;
  /** Gợi ý hiện dưới dòng hướng dẫn (vd kích thước khuyến nghị). */
  hint?: string;
  /**
   * Tỉ lệ khung cắt (rộng / cao). Có giá trị → ảnh mới chọn được kéo / zoom để căn chỉnh,
   * khi upload chỉ gửi phần nằm trong khung. Nên khớp tỉ lệ của khung `className`.
   */
  aspect?: number;
  /** Khung cắt tròn (avatar). Ảnh upload vẫn là hình vuông. */
  cropShape?: "rect" | "round";
  /** Gọi khi người dùng chọn / xoá ảnh (true = có thay đổi so với `url`). */
  onChange?: (changed: boolean) => void;
  ref?: Ref<DropImageRef>;
}

export interface DropImageRef {
  uploadImage: () => Promise<{ url: string }>;
}

const MAX_ZOOM = 3;

const getIdFromUrl = (url: string) => {
  const parts = url.split("/");
  return parts[parts.length - 1].split(".")[0];
};

const overlayButtonClass =
  "flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[#111827] shadow-sm transition-colors hover:bg-white xsm:h-9 xsm:py-0";
const deleteButtonClass =
  "flex-center h-[1.875rem] w-[1.875rem] cursor-pointer rounded-full bg-white/95 text-[#e5484d] shadow-sm transition-colors hover:bg-white xsm:h-9 xsm:w-9";

export default function DropImage({
  url,
  className,
  style = {},
  hint = "PNG, JPG, WEBP",
  aspect,
  cropShape = "rect",
  onChange,
  ref,
}: DropImageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<string | undefined>(url);
  const [dragging, setDragging] = useState(false);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropArea, setCropArea] = useState<Area | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ảnh mới chọn (data URL) mới cắt được; ảnh cũ từ server khác origin → canvas không đọc được.
  const cropping = !!aspect && !!file && !!image;

  const handleImageUpload = (f: File) => {
    if (!f.type.startsWith("image/")) {
      alert("Định dạng file không đúng");
      return;
    }
    const fileReader = new FileReader();
    fileReader.readAsDataURL(f);
    fileReader.onloadend = () => {
      setImage(fileReader.result as string);
      setFile(f);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropArea(null);
      onChange?.(true);
    };
  };

  const pickFile = () => inputRef.current?.click();

  const removeImage = () => {
    setImage(undefined);
    setFile(null);
    setCropArea(null);
    onChange?.(!!url);
  };

  useImperativeHandle(ref, () => ({
    async uploadImage() {
      const formData = new FormData();
      if (image !== url) {
        if (url) formData.append("id", getIdFromUrl(url));
        if (image && file) {
          const upload =
            cropping && cropArea
              ? await cropImage(image, cropArea, file.name)
              : file;
          formData.append("image", upload);
        }
        const { data } = await request.post("images", formData);
        return data as { url: string };
      }
      return { url: url ?? "" };
    },
  }));

  return (
    <div
      className={cn(
        "group relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-disable bg-theme/50 text-text transition-colors",
        !image && "cursor-pointer hover:border-primary/60 hover:bg-primary/5",
        dragging && "border-primary bg-primary/10",
        image && "border-solid border-transparent",
        cropping && "rounded-xl bg-[#111827]",
        className,
        // Khung tròn do Cropper vẽ → vùng thao tác vẫn là hình chữ nhật.
        cropping && cropShape === "round" && "rounded-2xl",
      )}
      style={style}
      onClick={image ? undefined : pickFile}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) handleImageUpload(droppedFile);
        else alert("Định dạng file không đúng");
      }}
    >
      <input
        ref={inputRef}
        accept="image/*"
        type="file"
        hidden
        onChange={(e) => {
          const selectedFile = e.target.files?.[0];
          if (selectedFile) handleImageUpload(selectedFile);
          // Cho phép chọn lại đúng file vừa xoá.
          e.target.value = "";
        }}
      />
      {cropping ? (
        <>
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            maxZoom={MAX_ZOOM}
            aspect={aspect}
            cropShape={cropShape}
            showGrid={cropShape === "rect"}
            objectFit="cover"
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => setCropArea(pixels)}
            style={{
              cropAreaStyle: {
                border: "2px solid rgba(255,255,255,0.9)",
                color: "rgba(17,24,39,0.55)",
              },
            }}
          />

          <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-white xsm:hidden">
            <FontAwesomeIcon
              icon={faUpDownLeftRight}
              className="text-[0.625rem]"
            />
            <span className="text-[0.6875rem] text-white">
              Kéo để căn chỉnh
            </span>
          </div>
          <div className="absolute top-2 right-2 flex gap-1.5">
            <button
              type="button"
              onClick={pickFile}
              className={overlayButtonClass}
            >
              <FontAwesomeIcon icon={faArrowsRotate} className="text-xs" />
              <span className="text-xs font-semibold">Đổi ảnh</span>
            </button>
            <button
              type="button"
              onClick={removeImage}
              aria-label="Xoá ảnh"
              className={deleteButtonClass}
            >
              <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
            </button>
          </div>

          <div className="absolute bottom-2 left-1/2 flex w-[min(16rem,calc(100%-1rem))] -translate-x-1/2 items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-white xsm:gap-1 xsm:px-1 xsm:py-0.5">
            <button
              type="button"
              aria-label="Thu nhỏ"
              onClick={() => setZoom((z) => Math.max(1, z - 0.2))}
              className="flex-center cursor-pointer text-white/80 hover:text-white xsm:h-8 xsm:w-8"
            >
              <FontAwesomeIcon
                icon={faMagnifyingGlassMinus}
                className="text-xs"
              />
            </button>
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              aria-label="Phóng to"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-primary"
            />
            <button
              type="button"
              aria-label="Phóng to"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 0.2))}
              className="flex-center cursor-pointer text-white/80 hover:text-white xsm:h-8 xsm:w-8"
            >
              <FontAwesomeIcon
                icon={faMagnifyingGlassPlus}
                className="text-xs"
              />
            </button>
          </div>
        </>
      ) : image ? (
        <>
          <Image
            className="rounded-[inherit] object-cover"
            src={image}
            alt="Ảnh được tải lên"
            fill
            sizes="(max-width: 639.98px) 100vw, 50vw"
            unoptimized
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-[inherit] bg-black/45 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 xsm:items-end xsm:bg-transparent xsm:pb-2 xsm:opacity-100">
            <button
              type="button"
              onClick={pickFile}
              className={overlayButtonClass}
            >
              <FontAwesomeIcon icon={faArrowsRotate} className="text-xs" />
              <span className="text-xs font-semibold">Đổi ảnh</span>
            </button>
            <button
              type="button"
              onClick={removeImage}
              aria-label="Xoá ảnh"
              className={deleteButtonClass}
            >
              <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
            </button>
          </div>
        </>
      ) : (
        <div className="pointer-events-none flex flex-col items-center gap-2 p-4 text-center xsm:gap-1 xsm:p-2">
          <span
            className={cn(
              "flex-center h-11 w-11 rounded-full bg-surface text-primary shadow-sm transition-transform xsm:h-9 xsm:w-9",
              dragging && "scale-110",
            )}
          >
            <FontAwesomeIcon
              icon={dragging ? faCloudArrowUp : faImage}
              className="text-lg"
            />
          </span>
          <span className="text-sm font-semibold">
            {dragging ? (
              "Thả để tải ảnh lên"
            ) : (
              <>
                <span className="text-sm text-primary">Chọn ảnh</span> hoặc kéo
                thả vào đây
              </>
            )}
          </span>
          {hint && <span className="text-xs text-text/50">{hint}</span>}
        </div>
      )}
    </div>
  );
}

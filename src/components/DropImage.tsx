"use client";

import Image from "next/image";
import { useImperativeHandle, useRef, useState, type Ref } from "react";

import Button from "@/components/Button";
import request from "@/fetches/request";
import { cn } from "@/lib/utils";

interface DropImageProps {
  url?: string;
  className?: string;
  style?: React.CSSProperties;
  ref?: Ref<DropImageRef>;
}

export interface DropImageRef {
  uploadImage: () => Promise<{ url: string }>;
}

const DEFAULT_TEXT = "Kéo và thả để tải ảnh lên";

const getIdFromUrl = (url: string) => {
  const parts = url.split("/");
  return parts[parts.length - 1].split(".")[0];
};

export default function DropImage({
  url,
  className,
  style = {},
  ref,
}: DropImageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<string | undefined>(url);
  const [text, setText] = useState<string>(DEFAULT_TEXT);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (f: File) => {
    const fileReader = new FileReader();
    fileReader.readAsDataURL(f);
    fileReader.onloadend = () => {
      setImage(fileReader.result as string);
      setFile(f);
    };
  };

  useImperativeHandle(ref, () => ({
    async uploadImage() {
      const formData = new FormData();
      if (image !== url) {
        if (url) formData.append("id", getIdFromUrl(url));
        if (image && file) formData.append("image", file);
        const { data } = await request.post("images", formData);
        return data as { url: string };
      }
      return { url: url ?? "" };
    },
  }));

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-disable bg-surface leading-[1.875rem] text-text",
        className,
      )}
      style={style}
      onDragOver={(e) => {
        e.preventDefault();
        setText("Thả để tải ảnh");
      }}
      onDragLeave={() => setText(DEFAULT_TEXT)}
      onDrop={(e) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) handleImageUpload(droppedFile);
        else alert("Định dạng file không đúng");
      }}
    >
      {image ? (
        <>
          <button
            className="absolute top-0 right-0 z-1 flex h-[1.875rem] w-[3.125rem] items-center justify-center rounded-tr-2xl border-none bg-[red] outline-none"
            onClick={() => {
              setImage(undefined);
              setText(DEFAULT_TEXT);
            }}
          >
            X
          </button>
          <Image
            className="h-full w-full rounded-2xl object-cover"
            src={image}
            alt="Ảnh được tải lên"
            fill
            sizes="50vw"
            unoptimized
          />
        </>
      ) : (
        <>
          <div>{text}</div>
          <span>hoặc</span>
          <Button onClick={() => inputRef.current?.click()} variant="primary">
            Chọn File
          </Button>
          <input
            ref={inputRef}
            accept="image/*"
            type="file"
            hidden
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];
              if (selectedFile) handleImageUpload(selectedFile);
            }}
          />
        </>
      )}
    </div>
  );
}

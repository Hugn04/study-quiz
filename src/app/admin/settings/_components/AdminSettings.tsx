"use client";

import {
  faArrowRotateLeft,
  faBan,
  faCheck,
  faCloudArrowUp,
  faPalette,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";

import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import {
  DEFAULT_PRIMARY,
  EMPTY_SETTINGS,
  NO_FRAME,
  resolveSiteImages,
} from "@/configs/siteImages";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { cn } from "@/lib/utils";
import type { SiteSettings } from "@/types/settings";
import { isAdministrator } from "@/utils/roleController";

import { PageHeader, Panel } from "../../_components/ui";
import { refreshSiteSettings } from "../actions";

const PRESETS = [
  { name: "Cam (mặc định)", value: DEFAULT_PRIMARY },
  { name: "Đỏ", value: "#e11d48" },
  { name: "Hồng", value: "#db2777" },
  { name: "Tím", value: "#7c3aed" },
  { name: "Xanh dương", value: "#2563eb" },
  { name: "Xanh ngọc", value: "#0891b2" },
  { name: "Xanh lá", value: "#16a34a" },
  { name: "Vàng đậm", value: "#ca8a04" },
];

const HEX = /^#[0-9a-f]{6}$/i;

type ImageField =
  | "logo"
  | "default_card"
  | "default_avatar"
  | "default_banner"
  | "avatar_frame"
  | "og_image";

const IMAGE_FIELDS: {
  key: ImageField;
  label: string;
  hint: string;
  fallback: string;
  shape: string;
  /** Cho chọn "không dùng" (lưu NO_FRAME). */
  allowNone?: boolean;
}[] = [
  {
    key: "logo",
    label: "Logo",
    hint: "Ảnh vuông, nền trong suốt (PNG / SVG), ≥ 256×256px.",
    fallback: IMAGES.logo,
    shape: "aspect-square w-20 rounded-xl object-contain p-2",
  },
  {
    key: "default_card",
    label: "Ảnh đề mặc định",
    hint: "Cho đề chưa có ảnh bìa. Tỉ lệ 16:9, ≥ 1280×720px.",
    fallback: IMAGES.defaultCard,
    shape: "aspect-video w-36 rounded-lg object-cover",
  },
  {
    key: "default_avatar",
    label: "Avatar mặc định",
    hint: "Cho người chưa đặt avatar. Ảnh vuông, ≥ 256×256px.",
    fallback: IMAGES.defaultAvatar,
    shape: "aspect-square w-20 rounded-full object-cover",
  },
  {
    key: "default_banner",
    label: "Ảnh bìa trang cá nhân",
    hint: "Cho người chưa đặt ảnh bìa. Tỉ lệ khoảng 16:5, ≥ 1600px chiều ngang.",
    fallback: IMAGES.defaultBanner,
    shape: "aspect-[16/5] w-44 rounded-lg object-cover",
  },
  {
    key: "avatar_frame",
    label: "Khung avatar quản trị",
    hint: "Viền quanh avatar của Quản trị viên / Quản lý. PNG vuông nền trong suốt, chừa trống ~80% ở giữa cho avatar, ≥ 256×256px.",
    fallback: IMAGES.frame,
    shape: "aspect-square w-20 object-contain",
    allowNone: true,
  },
  {
    key: "og_image",
    label: "Ảnh chia sẻ mạng xã hội",
    hint: "Hiện khi chia sẻ link lên Facebook, Zalo, Messenger (trang chưa có ảnh riêng). Khổ 1200×630px. Đề thi dùng ảnh bìa của đề, trang cá nhân dùng avatar.",
    fallback: IMAGES.defaultBanner,
    shape: "aspect-[1200/630] w-44 rounded-lg object-cover",
  },
];

/** Một ô cấu hình ảnh: xem trước + tải ảnh lên + về mặc định. */
function ImageSetting({
  field,
  value,
  onChange,
}: {
  field: (typeof IMAGE_FIELDS)[number];
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const { showToast } = useGlobalContext();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Vui lòng chọn file ảnh");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("Ảnh tối đa 10MB");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const { data } = await request.post<{ url: string }>("images", form);
      onChange(data.url);
    } catch {
      showToast("Tải ảnh lên thất bại");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-4 border-b border-solid border-disable px-5 py-4 last:border-b-0 xsm:flex-col xsm:items-start xsm:px-4">
      <div className="flex w-44 shrink-0 justify-center rounded-xl bg-theme/60 p-2 xsm:w-full">
        {value === NO_FRAME ? (
          <span className="flex aspect-square w-20 items-center justify-center rounded-full border-2 border-dashed border-disable text-center text-[0.6875rem] text-text/45">
            Không khung
          </span>
        ) : (
          <Image
            src={value || field.fallback}
            alt={field.label}
            width={320}
            height={180}
            unoptimized={!!value}
            className={cn("h-auto max-w-full", field.shape)}
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-sm">{field.label}</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[0.6875rem] font-medium",
              value === NO_FRAME
                ? "bg-rose-500/12 text-rose-600"
                : value
                  ? "bg-primary/12 text-primary"
                  : "bg-theme text-text/55",
            )}
          >
            {value === NO_FRAME
              ? "Không dùng"
              : value
                ? "Tùy chỉnh"
                : "Mặc định"}
          </span>
        </p>
        <p className="mt-1 text-xs text-text/55">{field.hint}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload(file);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-solid border-disable bg-surface px-3.5 text-sm font-medium hover:border-primary/50 hover:text-primary disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faCloudArrowUp} className="text-xs" />
            <span className="text-sm">
              {uploading ? "Đang tải..." : "Tải ảnh lên"}
            </span>
          </button>
          {field.allowNone && value !== NO_FRAME && (
            <button
              type="button"
              onClick={() => onChange(NO_FRAME)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm text-text/60 hover:bg-rose-500/10 hover:text-rose-600"
            >
              <FontAwesomeIcon icon={faBan} className="text-xs" />
              <span className="text-sm">Không dùng khung</span>
            </button>
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm text-text/60 hover:bg-theme hover:text-text"
            >
              <FontAwesomeIcon icon={faArrowRotateLeft} className="text-xs" />
              <span className="text-sm">Về mặc định</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Bản xem trước dùng cấu hình đang chỉnh (chưa lưu). */
function LivePreview({ draft }: { draft: SiteSettings }) {
  const images = resolveSiteImages(draft);
  const style = {
    "--primary": draft.primary_color || DEFAULT_PRIMARY,
  } as CSSProperties;

  return (
    <div
      style={style}
      className="overflow-hidden rounded-xl border border-solid border-disable bg-theme"
    >
      {/* Thanh trên cùng */}
      <div className="flex items-center gap-3 border-b border-solid border-disable bg-surface px-4 py-2.5">
        <Image
          src={images.logo}
          alt="Logo"
          width={64}
          height={64}
          unoptimized={!!draft.logo}
          className="h-7 w-7 object-contain"
        />
        <span className="text-sm font-bold">HUBTQUIZ</span>
        <span className="ml-auto text-xs font-semibold text-primary">
          Đề thi
        </span>
        <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
          Tạo đề thi
        </span>
      </div>

      <div className="flex flex-col gap-3 p-4">
        {/* Thẻ đề */}
        <div className="overflow-hidden rounded-xl border border-solid border-disable bg-surface">
          <Image
            src={images.defaultCard}
            alt="Ảnh đề mặc định"
            width={480}
            height={270}
            unoptimized={!!draft.default_card}
            className="aspect-video w-full object-cover"
          />
          <div className="flex flex-col gap-2 p-3">
            <span className="w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              Công nghệ thông tin
            </span>
            <p className="text-sm font-semibold">Mạng máy tính</p>
            <div className="flex items-center gap-2">
              <Image
                src={images.defaultAvatar}
                alt="Avatar mặc định"
                width={48}
                height={48}
                unoptimized={!!draft.default_avatar}
                className="h-6 w-6 rounded-full object-cover"
              />
              <span className="text-xs text-text/60">Người dùng mới</span>
              <span className="ml-auto rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white">
                Xem đề
              </span>
            </div>
          </div>
        </div>

        {/* Ảnh bìa trang cá nhân */}
        <div className="relative overflow-hidden rounded-xl bg-surface">
          <Image
            src={images.defaultBanner}
            alt="Ảnh bìa mặc định"
            width={480}
            height={150}
            unoptimized={!!draft.default_banner}
            className="aspect-[16/5] w-full object-cover"
          />
          <Image
            src={images.defaultAvatar}
            alt=""
            width={96}
            height={96}
            unoptimized={!!draft.default_avatar}
            className="absolute bottom-2 left-3 h-12 w-12 rounded-full border-2 border-solid border-surface object-cover"
          />
        </div>

        {/* Khung avatar quản trị */}
        <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            {images.avatarFrame && (
              <Image
                src={images.avatarFrame}
                alt="Khung avatar quản trị"
                width={96}
                height={96}
                unoptimized={!!draft.avatar_frame}
                className="pointer-events-none absolute inset-0 z-1 h-full w-full"
              />
            )}
            <Image
              src={images.defaultAvatar}
              alt=""
              width={96}
              height={96}
              unoptimized={!!draft.default_avatar}
              className={cn(
                "rounded-full object-cover",
                images.avatarFrame ? "h-4/5 w-4/5" : "h-full w-full",
              )}
            />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Quản trị viên</p>
            <p className="text-xs text-text/55">
              {images.avatarFrame ? "Avatar có khung" : "Không dùng khung"}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <span className="flex-1 rounded-lg border border-solid border-primary py-1.5 text-center text-xs font-semibold text-primary">
            Nút viền
          </span>
          <span className="flex-1 rounded-lg bg-primary/12 py-1.5 text-center text-xs font-semibold text-primary">
            Nút nhạt
          </span>
          <span className="flex-1 rounded-lg bg-primary py-1.5 text-center text-xs font-semibold text-white">
            Nút chính
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Giao diện site (CHỈ administrator): màu chủ đạo, logo, ảnh mặc định.
 * Chỉnh → xem trước ngay → "Lưu thay đổi" mới áp dụng cho toàn site.
 */
export default function AdminSettings() {
  const { user } = useAuth();
  const { settings, apply } = useSiteSettings();
  const { showToast } = useGlobalContext();
  const saved: SiteSettings = settings ?? EMPTY_SETTINGS;
  const [draft, setDraft] = useState<SiteSettings>(saved);
  const [hexInput, setHexInput] = useState(
    saved.primary_color ?? DEFAULT_PRIMARY,
  );
  const [saving, setSaving] = useState(false);

  if (!isAdministrator(user?.role)) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-xl text-violet-500">
          <FontAwesomeIcon icon={faShieldHalved} />
        </span>
        <h1 className="text-lg font-semibold">
          Chỉ quản trị viên được chỉnh giao diện
        </h1>
        <Link
          href={ROUTES.admin}
          className="text-sm font-semibold text-primary hover:underline"
        >
          Về trang tổng quan
        </Link>
      </div>
    );
  }

  const color = draft.primary_color || DEFAULT_PRIMARY;
  const changes = (Object.keys(draft) as (keyof SiteSettings)[]).filter(
    (key) => (draft[key] || null) !== (saved[key] || null),
  );
  const dirty = changes.length > 0;

  const setColor = (value: string) => {
    setHexInput(value);
    // Màu mặc định → lưu null (theo giao diện gốc).
    setDraft((d) => ({
      ...d,
      primary_color:
        value.toLowerCase() === DEFAULT_PRIMARY ? null : value.toLowerCase(),
    }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const body = Object.fromEntries(
        changes.map((key) => [key, draft[key] || null]),
      );
      const { data } = await request.put<SiteSettings>("admin/settings", body);
      apply(data);
      setDraft(data);
      await refreshSiteSettings();
      showToast("Đã lưu giao diện cho toàn site", { type: "success" });
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      showToast(message || "Lưu thất bại");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Giao diện"
        description="Màu chủ đạo, logo và ảnh mặc định của toàn site. Xem trước bên phải, bấm Lưu để áp dụng cho mọi người."
        actions={
          <>
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setDraft(saved);
                  setHexInput(saved.primary_color ?? DEFAULT_PRIMARY);
                }}
                className="h-10 cursor-pointer rounded-xl px-4 text-sm font-medium text-text/60 hover:bg-surface hover:text-text"
              >
                Hủy thay đổi
              </button>
            )}
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={save}
              className="flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-[0_0.5rem_1.25rem_color-mix(in_srgb,var(--primary)_30%,transparent)] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              <FontAwesomeIcon icon={faCheck} className="text-xs" />
              <span className="text-sm">
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-5 xsm:grid-cols-1 xsm:gap-3">
        <div className="flex flex-col gap-5 xsm:gap-3">
          {/* ---------- Màu chủ đạo ---------- */}
          <Panel title="Màu chủ đạo">
            <div className="flex flex-col gap-4 px-5 py-4 xsm:px-4">
              <div className="flex flex-wrap gap-2.5">
                {PRESETS.map((preset) => {
                  const active = color.toLowerCase() === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      title={preset.name}
                      aria-label={preset.name}
                      aria-pressed={active}
                      onClick={() => setColor(preset.value)}
                      style={{ backgroundColor: preset.value }}
                      className={cn(
                        "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-110",
                        active &&
                          "ring-2 ring-text/70 ring-offset-2 ring-offset-surface",
                      )}
                    >
                      {active && (
                        <FontAwesomeIcon icon={faCheck} className="text-sm" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-solid border-disable bg-surface pr-3 pl-1.5">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    aria-label="Chọn màu tùy ý"
                    className="h-7 w-9 cursor-pointer rounded-lg border-none bg-transparent p-0"
                  />
                  <FontAwesomeIcon
                    icon={faPalette}
                    className="text-xs text-text/50"
                  />
                  <span className="text-sm">Màu tùy ý</span>
                </label>
                <input
                  value={hexInput}
                  onChange={(e) => {
                    const value = e.target.value.trim();
                    setHexInput(value);
                    if (HEX.test(value)) setColor(value);
                  }}
                  maxLength={7}
                  aria-label="Mã màu"
                  className={cn(
                    "h-10 w-28 rounded-xl border border-solid bg-surface px-3 font-mono text-sm uppercase outline-none",
                    HEX.test(hexInput)
                      ? "border-disable focus:border-primary"
                      : "border-rose-500",
                  )}
                />
                {draft.primary_color && (
                  <button
                    type="button"
                    onClick={() => setColor(DEFAULT_PRIMARY)}
                    className="flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm text-text/60 hover:bg-theme hover:text-text"
                  >
                    <FontAwesomeIcon
                      icon={faArrowRotateLeft}
                      className="text-xs"
                    />
                    <span className="text-sm">Về màu mặc định</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-text/50">
                Nút, liên kết, nhãn và điểm nhấn trên toàn site đổi theo màu
                này. Chọn màu đủ đậm để chữ trắng trên nút vẫn dễ đọc.
              </p>
            </div>
          </Panel>

          {/* ---------- Ảnh ---------- */}
          <Panel title="Logo, ảnh mặc định và khung avatar">
            {IMAGE_FIELDS.map((field) => (
              <ImageSetting
                key={field.key}
                field={field}
                value={draft[field.key]}
                onChange={(url) =>
                  setDraft((d) => ({ ...d, [field.key]: url }))
                }
              />
            ))}
          </Panel>
        </div>

        {/* ---------- Xem trước ---------- */}
        <div className="sticky top-[calc(var(--sticky-top)+1rem)] xsm:static">
          <Panel
            title="Xem trước"
            extra={
              dirty && (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-600">
                  Chưa lưu
                </span>
              )
            }
          >
            <div className="p-4">
              <LivePreview draft={draft} />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

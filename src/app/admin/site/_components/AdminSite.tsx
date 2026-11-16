"use client";

import {
  faBullhorn,
  faCircleCheck,
  faCircleInfo,
  faShieldHalved,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isAxiosError } from "axios";
import { useState, type ReactNode } from "react";

import { isAnnouncementActive } from "@/components/AnnouncementBar";
import { SITE } from "@/configs/seo";
import { EMPTY_SETTINGS } from "@/configs/siteImages";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { cn } from "@/lib/utils";
import type { Announcement, SiteSettings } from "@/types/settings";
import { isAdministrator } from "@/utils/roleController";

import { fieldClass, PageHeader, Panel } from "../../_components/ui";
import { refreshSiteSettings } from "../../settings/actions";

type InfoKey =
  | "site_name"
  | "site_description"
  | "contact_email"
  | "facebook_url"
  | "youtube_url"
  | "tiktok_url";

const INFO_FIELDS: {
  key: InfoKey;
  label: string;
  placeholder: string;
  max: number;
  multiline?: boolean;
}[] = [
  { key: "site_name", label: "Tên site", placeholder: SITE.name, max: 60 },
  {
    key: "site_description",
    label: "Mô tả ngắn (chân trang, SEO)",
    placeholder: SITE.description,
    max: 300,
    multiline: true,
  },
  {
    key: "contact_email",
    label: "Email liên hệ",
    placeholder: "lienhe@example.com",
    max: 120,
  },
  {
    key: "facebook_url",
    label: "Facebook",
    placeholder: "https://facebook.com/...",
    max: 255,
  },
  {
    key: "youtube_url",
    label: "YouTube",
    placeholder: "https://youtube.com/@...",
    max: 255,
  },
  {
    key: "tiktok_url",
    label: "TikTok",
    placeholder: "https://tiktok.com/@...",
    max: 255,
  },
];

const TONES = [
  {
    value: "info",
    label: "Thông tin",
    icon: faCircleInfo,
    className: "bg-sky-600 text-white",
  },
  {
    value: "success",
    label: "Tin vui",
    icon: faCircleCheck,
    className: "bg-emerald-600 text-white",
  },
  {
    value: "warning",
    label: "Lưu ý",
    icon: faTriangleExclamation,
    className: "bg-amber-400 text-black",
  },
  {
    value: "danger",
    label: "Khẩn",
    icon: faTriangleExclamation,
    className: "bg-rose-600 text-white",
  },
] as const;

const EMPTY_ANNOUNCEMENT: Announcement = {
  enabled: false,
  message: "",
  link: "",
  tone: "info",
  starts_at: null,
  ends_at: null,
};

/** ISO → giá trị cho <input type="datetime-local"> (giờ máy người dùng). */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (value: string) =>
  value ? new Date(value).toISOString() : null;

const firstError = (error: unknown, fallback: string) => {
  if (
    !isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(
      error,
    )
  )
    return fallback;
  const data = error.response?.data;
  return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

export default function AdminSite() {
  const { user } = useAuth();
  const { settings, apply } = useSiteSettings();
  const { showToast } = useGlobalContext();
  const saved: SiteSettings = settings ?? EMPTY_SETTINGS;

  const [info, setInfo] = useState<Record<InfoKey, string>>(
    () =>
      Object.fromEntries(
        INFO_FIELDS.map((f) => [f.key, saved[f.key] ?? ""]),
      ) as Record<InfoKey, string>,
  );
  const [ann, setAnn] = useState<Announcement>(() => ({
    ...EMPTY_ANNOUNCEMENT,
    ...saved.announcement,
    message: saved.announcement?.message ?? "",
    link: saved.announcement?.link ?? "",
  }));
  const [saving, setSaving] = useState<"info" | "ann" | null>(null);

  if (!isAdministrator(user?.role)) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-xl text-violet-500">
          <FontAwesomeIcon icon={faShieldHalved} />
        </span>
        <h1 className="text-lg font-semibold">
          Chỉ quản trị viên được sửa thông tin site
        </h1>
      </div>
    );
  }

  const save = async (kind: "info" | "ann", body: Partial<SiteSettings>) => {
    setSaving(kind);
    try {
      const { data } = await request.put<SiteSettings>("admin/settings", body);
      apply(data);
      await refreshSiteSettings();
      showToast(
        kind === "info" ? "Đã lưu thông tin site" : "Đã lưu thông báo",
        { type: "success" },
      );
    } catch (error) {
      showToast(firstError(error, "Lưu thất bại"));
    } finally {
      setSaving(null);
    }
  };

  const infoDirty = INFO_FIELDS.some(
    (f) => (info[f.key].trim() || null) !== (saved[f.key] || null),
  );
  const tone = TONES.find((t) => t.value === ann.tone) ?? TONES[0];
  const live = isAnnouncementActive(saved.announcement);

  return (
    <>
      <PageHeader
        title="Thông tin site"
        description="Tên, mô tả, liên hệ, mạng xã hội và thanh thông báo trên cùng."
      />

      <div className="grid grid-cols-2 gap-5 xsm:grid-cols-1">
        <Panel title="Thông tin chung">
          <form
            className="space-y-4 p-5 xsm:p-4"
            onSubmit={(e) => {
              e.preventDefault();
              save(
                "info",
                Object.fromEntries(
                  INFO_FIELDS.map((f) => [f.key, info[f.key].trim() || null]),
                ),
              );
            }}
          >
            {INFO_FIELDS.map((f) => (
              <Field key={f.key} label={f.label}>
                {f.multiline ? (
                  <textarea
                    value={info[f.key]}
                    maxLength={f.max}
                    rows={3}
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      setInfo((s) => ({ ...s, [f.key]: e.target.value }))
                    }
                    className="resize-none rounded-xl border border-solid border-disable bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                ) : (
                  <input
                    value={info[f.key]}
                    maxLength={f.max}
                    type={
                      f.key === "contact_email"
                        ? "email"
                        : f.key.endsWith("_url")
                          ? "url"
                          : "text"
                    }
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      setInfo((s) => ({ ...s, [f.key]: e.target.value }))
                    }
                    className={fieldClass}
                  />
                )}
              </Field>
            ))}
            <p className="text-xs text-text/50">
              Để trống = dùng giá trị mặc định.
            </p>
            <button
              type="submit"
              disabled={!infoDirty || saving !== null}
              className="h-10 w-full cursor-pointer rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving === "info" ? "Đang lưu..." : "Lưu thông tin"}
            </button>
          </form>
        </Panel>

        <Panel
          title="Thanh thông báo"
          extra={
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                live
                  ? "bg-emerald-500/12 text-emerald-600"
                  : "bg-theme text-text/55",
              )}
            >
              {live ? "Đang hiển thị" : "Đang tắt"}
            </span>
          }
        >
          <form
            className="space-y-4 p-5 xsm:p-4"
            onSubmit={(e) => {
              e.preventDefault();
              save("ann", {
                announcement: {
                  ...ann,
                  message: ann.message?.trim() || null,
                  link: ann.link?.trim() || null,
                },
              });
            }}
          >
            {/* Xem trước */}
            <div
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-medium",
                tone.className,
                !ann.enabled && "opacity-50",
              )}
            >
              <FontAwesomeIcon icon={tone.icon} className="text-sm" />
              <span className="text-sm">
                {ann.message?.trim() || "Nội dung thông báo hiển thị ở đây"}
                {ann.link?.trim() && (
                  <u className="ml-2 text-sm font-semibold">Xem chi tiết</u>
                )}
              </span>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-theme px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <FontAwesomeIcon icon={faBullhorn} className="text-primary" />
                <span className="text-sm">Bật thông báo</span>
              </span>
              <input
                type="checkbox"
                checked={ann.enabled}
                onChange={(e) =>
                  setAnn((a) => ({ ...a, enabled: e.target.checked }))
                }
                className="h-5 w-5 accent-[var(--primary)]"
              />
            </label>

            <Field label="Nội dung">
              <textarea
                value={ann.message ?? ""}
                maxLength={300}
                rows={2}
                placeholder="Vd: Bảo trì hệ thống 22:00–23:00 tối nay"
                onChange={(e) =>
                  setAnn((a) => ({ ...a, message: e.target.value }))
                }
                className="resize-none rounded-xl border border-solid border-disable bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </Field>
            <Field label="Link (không bắt buộc)">
              <input
                value={ann.link ?? ""}
                maxLength={255}
                placeholder="https://... hoặc /exam"
                onChange={(e) =>
                  setAnn((a) => ({ ...a, link: e.target.value }))
                }
                className={fieldClass}
              />
            </Field>

            <div>
              <p className="mb-1.5 text-sm font-medium">Kiểu</p>
              <div className="flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={ann.tone === t.value}
                    onClick={() => setAnn((a) => ({ ...a, tone: t.value }))}
                    className={cn(
                      "flex h-9 cursor-pointer items-center gap-2 rounded-full border border-solid px-3 text-sm transition-colors",
                      ann.tone === t.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-disable hover:border-primary/50",
                    )}
                  >
                    <span className={cn("h-3 w-3 rounded-full", t.className)} />
                    <span className="text-sm">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 xsm:grid-cols-1">
              <Field label="Bắt đầu (không bắt buộc)">
                <input
                  type="datetime-local"
                  value={toLocalInput(ann.starts_at)}
                  onChange={(e) =>
                    setAnn((a) => ({
                      ...a,
                      starts_at: fromLocalInput(e.target.value),
                    }))
                  }
                  className={fieldClass}
                />
              </Field>
              <Field label="Kết thúc (không bắt buộc)">
                <input
                  type="datetime-local"
                  value={toLocalInput(ann.ends_at)}
                  onChange={(e) =>
                    setAnn((a) => ({
                      ...a,
                      ends_at: fromLocalInput(e.target.value),
                    }))
                  }
                  className={fieldClass}
                />
              </Field>
            </div>

            <button
              type="submit"
              disabled={saving !== null}
              className="h-10 w-full cursor-pointer rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving === "ann" ? "Đang lưu..." : "Lưu thông báo"}
            </button>
          </form>
        </Panel>
      </div>
    </>
  );
}

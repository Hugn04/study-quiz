"use client";

import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, useState } from "react";

import Button from "@/components/Button";
import DropImage, { type DropImageRef } from "@/components/DropImage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/auth";

export type EditMode = "banner" | "avatar" | "name";

type ProfilePatch = Partial<Pick<UserProfile, "banner" | "avatar" | "name">>;

const NAME_MAX = 50;
/** Tỉ lệ banner (rộng / cao) — dùng chung cho khung cắt và khung hiển thị để cắt sao hiện vậy. */
export const BANNER_ASPECT = 3;

const CONTENT: Record<EditMode, { title: string; description: string }> = {
  banner: {
    title: "Đổi ảnh bìa",
    description: "Chọn ảnh ngang rồi kéo / phóng to để căn phần muốn hiển thị.",
  },
  avatar: {
    title: "Đổi ảnh đại diện",
    description:
      "Chọn ảnh rồi kéo / phóng to để căn khuôn mặt vào giữa khung tròn.",
  },
  name: {
    title: "Đổi tên hiển thị",
    description: "Tên này hiện trên trang cá nhân và các đề thi bạn tạo.",
  },
};

function EditForm({
  mode,
  profile,
  onClose,
  onSaved,
}: {
  mode: EditMode;
  profile: UserProfile;
  onClose: () => void;
  onSaved: (patch: ProfilePatch) => void;
}) {
  const { showToast } = useGlobalContext();
  const imageRef = useRef<DropImageRef>(null);
  const [imageChanged, setImageChanged] = useState(false);
  const [name, setName] = useState(profile.name);
  const [saving, setSaving] = useState(false);

  const trimmedName = name.trim();
  const canSave =
    !saving &&
    (mode === "name"
      ? !!trimmedName && trimmedName !== profile.name
      : imageChanged);

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      let patch: ProfilePatch;
      if (mode === "name") {
        patch = { name: trimmedName };
      } else {
        const data = await imageRef.current?.uploadImage();
        if (!data) throw new Error("Upload failed");
        patch = { [mode]: data.url };
      }
      await request.patch("users/me", patch);
      onSaved(patch);
      showToast(mode === "name" ? "Đã cập nhật tên" : "Đã cập nhật ảnh", {
        type: "success",
      });
      onClose();
    } catch (error) {
      console.log(error);
      showToast("Cập nhật thất bại, vui lòng thử lại");
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex flex-col gap-5 xsm:gap-4"
    >
      <div className="flex flex-col gap-1 pr-8">
        <DialogTitle className="text-lg font-bold xsm:text-base">
          {CONTENT[mode].title}
        </DialogTitle>
        <DialogDescription className="text-sm text-text/60">
          {CONTENT[mode].description}
        </DialogDescription>
      </div>

      {mode === "banner" && (
        <DropImage
          ref={imageRef}
          url={profile.banner}
          onChange={setImageChanged}
          hint="Ảnh ngang, tối thiểu 1200px chiều rộng"
          aspect={BANNER_ASPECT}
          className="h-auto w-full xsm:rounded-xl"
          style={{ aspectRatio: BANNER_ASPECT }}
        />
      )}
      {mode === "avatar" && (
        <div className="flex justify-center">
          <DropImage
            ref={imageRef}
            url={profile.avatar}
            onChange={setImageChanged}
            hint="Ảnh vuông, tối thiểu 400 × 400px"
            aspect={1}
            cropShape="round"
            className="h-[15rem] w-[15rem] rounded-full xsm:h-[16rem] xsm:w-[16rem]"
          />
        </div>
      )}
      {mode === "name" && (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Tên hiển thị</span>
          <input
            autoFocus
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nhập tên mới"
            className="h-11 w-full rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 focus:border-primary focus:ring-3 focus:ring-primary/15 xsm:text-[max(1rem,16px)]"
          />
          <span
            className={cn(
              "flex justify-between gap-2 text-xs text-text/50",
              !trimmedName && "text-[#e5484d]",
            )}
          >
            <span className="text-xs">
              {trimmedName ? "" : "Tên không được để trống"}
            </span>
            <span className="text-xs">
              {name.length}/{NAME_MAX}
            </span>
          </span>
        </label>
      )}

      <div className="flex justify-end gap-2 border-t border-solid border-disable pt-4 xsm:gap-3 xsm:border-t-0 xsm:pt-1 xsm:[&>.app-btn]:h-11 xsm:[&>.app-btn]:flex-1 xsm:[&>.app-btn]:justify-center xsm:[&>.app-btn]:rounded-xl">
        <Button
          type="button"
          variant="white"
          onClick={onClose}
          className="rounded-lg border border-solid border-disable [.app-btn+&]:ml-0"
        >
          Hủy
        </Button>
        <Button
          type="submit"
          variant="primary"
          disable={!canSave}
          className="min-w-[6.5rem] justify-center rounded-lg [.app-btn+&]:ml-0"
        >
          {saving ? (
            <span className="flex items-center gap-2 text-white">
              <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
              <span className="text-white">Đang lưu</span>
            </span>
          ) : (
            "Lưu"
          )}
        </Button>
      </div>
    </form>
  );
}

/** Dialog chỉnh sửa ảnh bìa / avatar / tên trên trang cá nhân. */
export default function ProfileEditDialog({
  mode,
  profile,
  onClose,
  onSaved,
}: {
  mode: EditMode | null;
  profile: UserProfile;
  onClose: () => void;
  onSaved: (patch: ProfilePatch) => void;
}) {
  return (
    <Dialog open={!!mode} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(
          "gap-0 rounded-2xl border border-solid border-disable bg-surface p-6 text-text",
          mode === "banner" ? "max-w-[42rem]" : "max-w-[28rem]",
          // Mobile: bottom sheet — sát đáy, rộng hết màn hình, trượt lên thay vì phóng to.
          "xsm:top-auto xsm:bottom-0 xsm:left-0 xsm:max-h-[92dvh] xsm:w-full xsm:max-w-none xsm:translate-x-0 xsm:translate-y-0 xsm:overflow-y-auto xsm:overscroll-contain xsm:rounded-t-2xl xsm:rounded-b-none xsm:border-x-0 xsm:border-b-0 xsm:px-4 xsm:pt-3 xsm:pb-[max(1rem,env(safe-area-inset-bottom))]",
          "xsm:data-[state=open]:slide-in-from-bottom xsm:data-[state=open]:zoom-in-100 xsm:data-[state=open]:duration-300 xsm:data-[state=closed]:slide-out-to-bottom xsm:data-[state=closed]:zoom-out-100",
        )}
      >
        {/* Thanh nắm (trang trí) như bottom sheet. */}
        <div
          aria-hidden
          className="mx-auto mb-3 hidden h-1.5 w-10 rounded-full bg-text/15 xsm:block"
        />
        {/* key: mở lại thì form reset về giá trị hiện tại. */}
        {mode && (
          <EditForm
            key={mode}
            mode={mode}
            profile={profile}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

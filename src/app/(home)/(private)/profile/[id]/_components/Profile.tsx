"use client";

import { faFolderOpen } from "@fortawesome/free-regular-svg-icons";
import {
  faCamera,
  faCirclePlay,
  faEnvelope,
  faFileLines,
  faHeart,
  faPen,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import FallbackImage from "@/components/FallbackImage";
import Avatar from "@/components/Avatar";
import Loading from "@/components/Loading";
import Button from "@/components/Button";
import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/auth";
import type { Example } from "@/types/exam";
import profilePath from "@/utils/profilePath";
import { getMessageRole, hasAvatarFrame } from "@/utils/roleController";

import ProfileEditDialog, {
  BANNER_ASPECT,
  type EditMode,
} from "./ProfileEditDialog";

export default function Profile({
  initialProfile = null,
}: {
  /** Profile đã fetch ở server (SSR). `null` → client tự fetch. */
  initialProfile?: UserProfile | null;
}) {
  const { images: siteImages } = useSiteSettings();
  const { user, auth } = useAuth();
  const params = useParams<{ id: string }>();
  // Segment có thể tới dạng URL-encoded (`%40name!12`).
  const profileParam = decodeURIComponent(params.id ?? "");
  const [userInfo, setUserInfo] = useState<UserProfile | undefined>(
    initialProfile ?? undefined,
  );
  // Profile đã có dữ liệu (từ server) → không fetch lại lần đầu.
  const loadedProfile = useRef<string | null>(
    initialProfile ? profileParam : null,
  );
  const [isError, setIsError] = useState(false);
  const [editMode, setEditMode] = useState<EditMode | null>(null);

  // `this` hoặc `<uuid của tôi>` → trang của chính mình.
  const profileId = profileParam.replace(/^@/, "");
  const isMyInfo = !!user && (profileId === "this" || profileId === user.uuid);

  useEffect(() => {
    if (loadedProfile.current === profileParam) return;
    loadedProfile.current = profileParam;
    request
      .get<UserProfile>(profilePath(profileParam))
      .then((data) => {
        setUserInfo(data.data);
      })
      .catch((err) => {
        console.log(err);
        setIsError(true);
      });
  }, [profileParam]);

  if (!userInfo) {
    if (isError) notFound();
    return (
      <div className="flex w-full justify-center py-10">
        <Loading />
      </div>
    );
  }

  const editBanner = () => setEditMode("banner");
  const editAvatar = () => setEditMode("avatar");
  const editName = () => setEditMode("name");
  const handleSaved = (patch: Partial<UserProfile>) => {
    setUserInfo((prev) => (prev ? { ...prev, ...patch } : prev));
    // Header đọc user từ AuthProvider → đồng bộ lại để avatar / tên đổi theo.
    auth(false);
  };

  const stats = [
    { label: "Đề thi", value: userInfo.examples.length, icon: faFileLines },
    {
      label: "Lượt thi",
      value: userInfo.examples.reduce((sum, e) => sum + e.count_test, 0),
      icon: faCirclePlay,
    },
    {
      label: "Lượt thích",
      value: userInfo.examples.reduce((sum, e) => sum + e.count_like, 0),
      icon: faHeart,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[68rem] px-6 py-6 xsm:px-3 xsm:py-3">
      <section className="overflow-hidden rounded-2xl border border-solid border-disable bg-surface text-text">
        <div className="relative w-full" style={{ aspectRatio: BANNER_ASPECT }}>
          <FallbackImage
            className="h-full w-full object-cover"
            alt=""
            width={2400}
            height={800}
            loading="eager"
            src={userInfo.banner}
            fallback={siteImages.defaultBanner}
          />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/30 to-transparent" />
          {isMyInfo && (
            <button
              type="button"
              onClick={editBanner}
              className="absolute top-3 right-3 flex cursor-pointer items-center gap-2 rounded-full bg-black/45 px-3.5 py-2 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
            >
              <FontAwesomeIcon icon={faCamera} className="text-xs" />
              <span className="text-xs font-semibold">Đổi ảnh bìa</span>
            </button>
          )}
        </div>

        {/* Hàng thông tin: có khoảng trên để tên / số liệu không dính mép ảnh bìa; chỉ avatar
            chồng lên ảnh bìa. Tên + số liệu canh giữa theo chiều dọc. */}
        <div className="flex items-center gap-6 px-8 pt-4 pb-5 xsm:flex-col xsm:gap-3 xsm:px-4 xsm:pt-0 xsm:pb-4">
          {/* Một vòng viền màu nền duy nhất (ring) + bóng nhẹ tách khỏi ảnh bìa. */}
          <div className="relative -mt-20 flex-none self-start rounded-full bg-surface ring-4 ring-surface shadow-[0_0.5rem_1.5rem_-0.75rem_rgb(15_23_42/0.35)] xsm:-mt-12 xsm:self-center">
            <Avatar
              url={userInfo.avatar}
              framed={hasAvatarFrame(userInfo.role)}
              bordered={false}
              size={128}
              className="xsm:h-24! xsm:w-24!"
            />
            {isMyInfo && (
              <button
                type="button"
                onClick={editAvatar}
                aria-label="Đổi avatar"
                className="flex-center absolute right-0.5 bottom-0.5 z-10 h-9 w-9 cursor-pointer rounded-full border-2 border-solid border-surface bg-primary text-white transition-[filter] hover:brightness-95 xsm:h-9 xsm:w-9"
              >
                <FontAwesomeIcon icon={faCamera} className="text-xs" />
              </button>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5 xsm:items-center xsm:text-center">
            <div className="flex max-w-full min-w-0 items-center gap-2">
              <h1 className="min-w-0 truncate text-[1.75rem] font-bold leading-tight xsm:text-xl">
                {userInfo.name}
              </h1>
              {isMyInfo && (
                <button
                  type="button"
                  onClick={editName}
                  aria-label="Đổi tên"
                  className="flex-center h-8 w-8 flex-none cursor-pointer rounded-full text-text/50 transition-colors hover:bg-theme hover:text-primary xsm:h-10 xsm:w-10"
                >
                  <FontAwesomeIcon icon={faPen} className="text-xs" />
                </button>
              )}
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-2 xsm:justify-center">
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {getMessageRole(userInfo.role)}
              </span>
              {isMyInfo && (
                <span className="flex min-w-0 items-center gap-1.5 text-sm text-text/60">
                  <FontAwesomeIcon icon={faEnvelope} className="text-xs" />
                  <span className="min-w-0 text-sm break-all">
                    {userInfo.email}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Số liệu: 1 khung chung, ngăn bằng vạch mảnh. */}
          <div className="grid flex-none grid-cols-3 divide-x divide-solid divide-disable rounded-2xl border border-solid border-disable bg-theme/50 py-3 xsm:w-full">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex min-w-[6.5rem] flex-col items-center gap-0.5 px-5 xsm:min-w-0 xsm:px-2"
              >
                <span className="flex items-center gap-1.5 text-lg font-bold">
                  <FontAwesomeIcon
                    icon={stat.icon}
                    className="text-xs text-primary"
                  />
                  <span className="text-lg font-bold">
                    {stat.value.toLocaleString("vi-VN")}
                  </span>
                </span>
                <span className="text-xs text-text/60 xsm:text-sm">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-solid border-disable bg-surface p-5 text-text xsm:mt-3 xsm:p-3">
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 text-lg font-bold wrap-break-word">
            {isMyInfo ? "Đề thi của tôi" : `Đề thi của ${userInfo.name}`}
          </h2>
          <span className="rounded-full bg-theme px-2 py-0.5 text-xs font-semibold text-text/70">
            {userInfo.examples.length}
          </span>
        </div>

        {userInfo.examples.length > 0 ? (
          <div className={cn(EXAM_GRID_CLASS, "px-0 pt-4 pb-0 xsm:px-0")}>
            {userInfo.examples.map((example, index) => (
              <CardExample
                key={example.id}
                index={index}
                // API trả kèm `user` cho từng đề (type UserProfile khai thiếu).
                example={example as Example}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-12 text-center">
            <span className="flex-center mb-4 h-14 w-14 rounded-2xl bg-primary/10 text-primary">
              <FontAwesomeIcon icon={faFolderOpen} className="text-xl" />
            </span>
            <h3 className="text-base font-semibold">Chưa có đề thi nào</h3>
            <p className="mt-1 text-sm text-text/60">
              {isMyInfo
                ? "Tạo đề đầu tiên để ôn tập và chia sẻ cho bạn bè."
                : `${userInfo.name} chưa đăng đề thi nào.`}
              {/* Mobile không hỗ trợ tạo đề → nhắc dùng máy tính thay cho nút. */}
              {isMyInfo && (
                <span className="hidden text-sm xsm:inline">
                  {" "}
                  Hãy mở trên máy tính để tạo đề.
                </span>
              )}
            </p>
            {isMyInfo && (
              <Button
                to={ROUTES.createExam}
                variant="primary"
                leftIcon={faPlus}
                className="mt-5 rounded-full xsm:hidden"
              >
                Tạo đề thi
              </Button>
            )}
          </div>
        )}
      </section>

      {isMyInfo && (
        <ProfileEditDialog
          mode={editMode}
          profile={userInfo}
          onClose={() => setEditMode(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

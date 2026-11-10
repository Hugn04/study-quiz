"use client";

import { faPen } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import DropImage, { type DropImageRef } from "@/components/DropImage";
import IMAGES from "@/configs/images";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/auth";
import type { Example } from "@/types/exam";
import profilePath from "@/utils/profilePath";

const popupClass = "flex flex-col items-center justify-center";
const bannerSizeClass =
  "h-[10.9375rem] w-[31.25rem] xsm:h-[9.375rem] xsm:max-w-[18.75rem]";

export default function Profile({
  initialProfile = null,
}: {
  /** Profile đã fetch ở server (SSR). `null` → client tự fetch. */
  initialProfile?: UserProfile | null;
}) {
  const { user } = useAuth();
  const params = useParams<{ email: string }>();
  // Segment có thể tới dạng URL-encoded (`%40name!12`).
  const email = decodeURIComponent(params.email ?? "");
  const [userInfo, setUserInfo] = useState<UserProfile | undefined>(
    initialProfile ?? undefined,
  );
  // Profile đã có dữ liệu (từ server) → không fetch lại lần đầu.
  const loadedEmail = useRef<string | null>(initialProfile ? email : null);
  const [isError, setIsError] = useState(false);
  const { popupWarning, toastPromise } = useGlobalContext();
  const refAvatar = useRef<DropImageRef>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // `@this` hoặc `@<slug của tôi>` → trang của chính mình.
  const profileSlug = email.replace(/^@/, "");
  const isMyInfo =
    !!user && (profileSlug === "this" || profileSlug === user.slug);

  useEffect(() => {
    if (loadedEmail.current === email) return;
    loadedEmail.current = email;
    request
      .get<UserProfile>(profilePath(email))
      .then((data) => {
        setUserInfo(data.data);
      })
      .catch((err) => {
        console.log(err);
        setIsError(true);
      });
  }, [email]);

  if (!userInfo) {
    if (isError) notFound();
    return <div />;
  }

  const editBanner = () => {
    popupWarning({
      message: (
        <div className={`${popupClass} ${bannerSizeClass}`}>
          <h1>Chỉnh sửa ảnh banner</h1>
          <DropImage
            className={bannerSizeClass}
            url={userInfo.banner}
            ref={refAvatar}
          />
        </div>
      ),
      accecpt: async () => {
        const toastDelete = toastPromise("Đang tải ảnh lên");
        try {
          const data = await refAvatar.current?.uploadImage();
          if (data) {
            await request.patch("users/me", { banner: data.url });
            toastDelete.success("Tải ảnh thành công !");
          } else {
            toastDelete.error("Tải ảnh thất bại !");
          }
        } catch (error) {
          console.log(error);
          toastDelete.error("Tải ảnh thất bại !");
        }
      },
    });
  };

  const editAvatar = () => {
    popupWarning({
      message: (
        <div className={popupClass}>
          <h1>Chỉnh sửa avatar</h1>
          <DropImage
            className="h-[18.75rem] w-[18.75rem]"
            url={userInfo.avatar}
            ref={refAvatar}
          />
        </div>
      ),
      accecpt: async () => {
        const toastUpdate = toastPromise("Đang tải ảnh lên");
        try {
          const data = await refAvatar.current?.uploadImage();
          if (data) {
            await request.patch("users/me", { avatar: data.url });
            setUserInfo((prev) =>
              prev ? { ...prev, avatar: data.url } : prev,
            );
            toastUpdate.success("Tải ảnh thành công !");
          } else {
            toastUpdate.error("Tải ảnh thất bại !");
          }
        } catch (error) {
          console.log(error);
          toastUpdate.error("Tải ảnh thất bại !");
        }
      },
    });
  };

  const editName = () => {
    popupWarning({
      message: (
        <div className={popupClass}>
          <h1>Chỉnh sửa tên</h1>
          <input
            ref={nameRef}
            className="mb-2 h-11 w-[15.625rem] rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 focus:border-primary focus:ring-3 focus:ring-primary/15"
            placeholder="Vui lòng nhập tên mới"
          />
        </div>
      ),
      accecpt: async () => {
        const toastDelete = toastPromise("Đang chỉnh sửa...");
        const name = nameRef.current?.value;
        try {
          await request.patch("users/me", { name });
          setUserInfo((prev) => (prev ? { ...prev, name: name || "" } : prev));
          toastDelete.success("Chỉnh sửa thành công !");
        } catch (error) {
          console.log(error);
          toastDelete.error("Chỉnh sửa thất bại !");
        }
      },
    });
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative mb-20 h-[16.875rem] w-[68.125rem] xsm:mb-[3.125rem] xsm:w-full">
        <Image
          className="h-full w-full object-cover xsm:h-[14.375rem]"
          src={userInfo.banner || IMAGES.defaultBanner}
          alt=""
          width={2180}
          height={540}
          loading="eager"
          unoptimized={!!userInfo.banner}
        />
        {isMyInfo && (
          <Button
            onClick={editBanner}
            className="absolute right-[0.3125rem] bottom-[0.625rem] xsm:right-0 xsm:bottom-14 xsm:[zoom:0.8]"
            icon={faPen}
            variant="primary"
          />
        )}
        <div className="pointer-events-none absolute bottom-0 flex w-full translate-y-1/2 items-end gap-4 px-8 xsm:-bottom-[3.75rem] xsm:left-1/2 xsm:-translate-x-1/2 xsm:translate-y-0 xsm:flex-col xsm:items-center xsm:gap-0 xsm:[zoom:0.8]">
          <div className="pointer-events-auto relative flex items-center justify-center">
            <Avatar
              url={userInfo.avatar}
              frameUrl={userInfo.role === "admin" ? IMAGES.frame : ""}
              size={154}
            />
            {isMyInfo && (
              <Button
                onClick={editAvatar}
                className="pointer-events-auto absolute right-0 bottom-0 z-10"
                icon={faPen}
                variant="primary"
              />
            )}
          </div>
          <div className="pointer-events-auto relative my-4 flex gap-2 text-center font-bold text-text xsm:my-2">
            <span className="text-[1.75rem]">{userInfo.name}</span>
            {isMyInfo && (
              <Button onClick={editName} icon={faPen} variant="primary" />
            )}
          </div>
        </div>
      </div>

      <div className="mb-[1.875rem] h-auto rounded-[1rem] bg-surface p-4 text-text shadow-[0_0.625rem_0.625rem_0.25rem_rgba(0,0,0,0.04)] xsm:m-2">
        <h2>Đề thi của {userInfo.name}</h2>
        <div
          className={cn(
            EXAM_GRID_CLASS,
            "px-0 pt-4 pb-0 xsm:px-0 xsm:pt-4 xsm:pb-0",
          )}
        >
          {userInfo.examples.map((example, index) => (
            <CardExample
              key={example.id}
              index={index}
              // API trả kèm `user` cho từng đề (type UserProfile khai thiếu).
              example={example as Example}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

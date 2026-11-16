import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";

import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";
import { pageMetadata, shareImageUrl, SITE } from "@/configs/seo";
import { resolveSiteImages } from "@/configs/siteImages";
import { publicGet } from "@/fetches/publicRequest";
import { getSiteSettings } from "@/services/settings";

import Profile from "./_components/Profile";

type Props = { params: Promise<{ id: string }> };

type UserCard = {
  uuid: string;
  name: string;
  avatar: string | null;
  examples_count: number;
};

/** Tên + avatar công khai (GET users/{uuid}/card) — cho thẻ chia sẻ mạng xã hội. */
async function userCard(uuid: string) {
  "use cache";
  cacheLife("minutes");
  return publicGet<UserCard>(`users/${uuid}/card`);
}

/** Thẻ chia sẻ trang cá nhân: tên + ảnh avatar (không có avatar → avatar mặc định). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const user = /^[0-9a-f-]{36}$/i.test(id)
    ? await userCard(id).catch(() => null)
    : null;
  if (!user) return { title: "Trang cá nhân" };

  const avatar = user.avatar?.startsWith("http")
    ? shareImageUrl(user.avatar, "square")
    : resolveSiteImages(await getSiteSettings()).defaultAvatar;
  return pageMetadata({
    title: user.name,
    description: `Trang cá nhân của ${user.name} trên ${SITE.name}${
      user.examples_count > 0 ? ` · ${user.examples_count} đề thi` : ""
    }.`,
    path: ROUTES.profile(user.uuid),
    type: "profile",
    twitterCard: "summary",
    image: { url: avatar, alt: user.name },
    // Trang cần đăng nhập: vẫn có thẻ chia sẻ nhưng không cho Google index.
    noIndex: true,
  });
}

/** Trang cá nhân — render phía CLIENT (Profile tự gọi API theo slug trên URL). */
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex w-full justify-center py-10">
          <Loading />
        </div>
      }
    >
      <Profile />
    </Suspense>
  );
}

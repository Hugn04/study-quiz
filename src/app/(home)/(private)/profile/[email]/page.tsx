import type { Metadata } from "next";
import { Suspense } from "react";

import Loading from "@/components/Loading";
import { getProfile } from "@/services/exam";

import Profile from "./_components/Profile";

type Props = { params: Promise<{ email: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { email } = await params;
  const profile = await getProfile(decodeURIComponent(email));
  return { title: profile?.name ?? "Trang cá nhân" };
}

async function ProfileData({ params }: Props) {
  const { email } = await params;
  const initialProfile = await getProfile(decodeURIComponent(email));
  return <Profile initialProfile={initialProfile} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex w-full justify-center py-10">
          <Loading />
        </div>
      }
    >
      <ProfileData params={params} />
    </Suspense>
  );
}

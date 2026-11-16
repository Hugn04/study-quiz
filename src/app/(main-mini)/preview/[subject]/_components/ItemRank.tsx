"use client";

import type { ReactNode } from "react";

import Avatar from "@/components/Avatar";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import { hasAvatarFrame } from "@/utils/roleController";

type ItemRankProps = {
  rank: number;
  point: number;
  userInfo: User;
  /** Dòng của chính mình → tô nổi. */
  isMe?: boolean;
  className?: string;
  children: ReactNode;
};

const MEDAL: Record<number, string> = {
  1: "bg-[#f8cc3b] text-[#5c4300]",
  2: "bg-[#cfd6dd] text-[#3a4450]",
  3: "bg-[#e0a07a] text-[#4d2410]",
};

export default function ItemRank({
  rank = 1,
  point = 0,
  userInfo,
  isMe = false,
  className,
  children,
}: ItemRankProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-theme",
        isMe && "bg-primary/8 hover:bg-primary/10",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          MEDAL[rank] ?? "bg-theme text-text/60",
        )}
      >
        <span className="text-xs font-bold">{rank}</span>
      </span>
      <Avatar
        url={userInfo.avatar}
        size={36}
        framed={hasAvatarFrame(userInfo.role)}
      />
      <div className="min-w-0 flex-1 truncate text-sm font-medium [&_*]:text-sm">
        {children}
      </div>
      <span
        className={cn(
          "shrink-0 text-sm tabular-nums",
          rank <= 3 ? "font-bold" : "font-medium text-text/70",
        )}
      >
        {point}
        <span className="text-xs font-normal text-text/50"> đ</span>
      </span>
    </div>
  );
}

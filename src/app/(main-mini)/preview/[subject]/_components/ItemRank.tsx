"use client";

import { faTrophy } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ReactNode } from "react";

import Avatar from "@/components/Avatar";
import IMAGES from "@/configs/images";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

type ItemRankProps = {
  rank: number;
  point: number;
  userInfo: User;
  children: ReactNode;
};

export default function ItemRank({
  rank = 1,
  point = 0,
  userInfo,
  children,
}: ItemRankProps) {
  return (
    <div
      className={cn(
        "mb-2 flex h-[3.75rem] items-center justify-around rounded-lg bg-white text-black shadow-app",
        rank === 1 && "bg-[#f5dfad]",
        rank === 2 && "bg-[#60e6f2]",
        rank === 3 && "bg-[#f76f79]",
      )}
    >
      <h1 className="px-2 text-xl font-bold">{rank}</h1>
      <Avatar
        url={userInfo.avatar}
        size={50}
        frameUrl={userInfo.role === "admin" ? IMAGES.frame : ""}
      />
      <div className="w-[10.625rem] overflow-hidden text-ellipsis whitespace-nowrap [&_*]:text-black">
        {children}
      </div>
      <div className={cn(rank === 1 && "font-bold")}>{point}đ</div>
      <FontAwesomeIcon
        className={cn(
          "text-transparent",
          rank === 1 && "text-[#f8cc3b]",
          rank === 2 && "text-[#adb6bf]",
          rank === 3 && "text-[#bc6456]",
        )}
        icon={faTrophy}
      />
    </div>
  );
}

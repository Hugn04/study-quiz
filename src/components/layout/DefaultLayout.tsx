"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import Header from "./Header";
import SideBar from "./SideBar";

type DefaultLayoutProps = { children: ReactNode; sideBarMini?: boolean };

/** Layout mặc định: Header + SideBar + nội dung cuộn riêng. */
export default function DefaultLayout({
  children,
  sideBarMini,
}: DefaultLayoutProps) {
  const [stateSideBar, setStateSideBar] = useState(false);
  const toggle = () => setStateSideBar((s) => !s);

  return (
    <>
      <Header onToggleSideBar={toggle} />
      <div className="flex w-screen flex-1 overflow-auto bg-theme">
        <div
          className={cn(
            "fixed top-0 left-0 z-1 hidden h-screen w-screen bg-[rgba(127,127,127,0.419)]",
            stateSideBar && "xsm:block",
          )}
          onClick={toggle}
        />
        <SideBar stateSideBar={stateSideBar} sideBarMini={sideBarMini} />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </>
  );
}

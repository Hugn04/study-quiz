"use client";

import { useState, type ReactNode } from "react";

import Header from "./Header";
import SideBar from "./SideBar";

type DefaultLayoutProps = { children: ReactNode; sideBarMini?: boolean };

/** Layout mặc định: Header (sticky) + SideBar (sticky) + nội dung — cả trang cuộn bằng body. */
export default function DefaultLayout({
  children,
  sideBarMini,
}: DefaultLayoutProps) {
  const [stateSideBar, setStateSideBar] = useState(false);
  const toggle = () => setStateSideBar((s) => !s);
  const close = () => setStateSideBar(false);

  return (
    <>
      <Header onToggleSideBar={toggle} />
      <div className="flex w-full flex-1 bg-theme">
        <SideBar
          stateSideBar={stateSideBar}
          sideBarMini={sideBarMini}
          onClose={close}
        />
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </>
  );
}

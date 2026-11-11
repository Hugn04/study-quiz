"use client";

import { useState, type ReactNode } from "react";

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
  const close = () => setStateSideBar(false);

  return (
    <>
      <Header onToggleSideBar={toggle} />
      <div className="flex w-full flex-1 overflow-auto bg-theme">
        <SideBar
          stateSideBar={stateSideBar}
          sideBarMini={sideBarMini}
          onClose={close}
        />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </>
  );
}

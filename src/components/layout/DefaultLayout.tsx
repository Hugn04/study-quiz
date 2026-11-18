"use client";

import { useState, type ReactNode } from "react";

import Header from "./Header";
import SideBar from "./SideBar";

type DefaultLayoutProps = { children: ReactNode; sideBarMini?: boolean };

/**
 * Layout mặc định: Header (sticky, có menu điều hướng + dropdown trên PC) + nội dung — cả
 * trang cuộn bằng body. SideBar chỉ còn là menu kéo ra trên mobile.
 */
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
        {/* PC: không còn sidebar (điều hướng nằm trên header). Mobile: menu kéo ra. */}
        <div className="hidden xsm:block">
          <SideBar
            stateSideBar={stateSideBar}
            sideBarMini={sideBarMini}
            onClose={close}
          />
        </div>
        {/* PC: nội dung nằm giữa, rộng tối đa --page-max (chừa đều 2 bên). */}
        <main className="flex min-w-0 flex-1 flex-col lg:mx-auto lg:max-w-(--page-max)">
          {children}
        </main>
      </div>
    </>
  );
}

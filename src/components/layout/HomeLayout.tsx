"use client";

import { useState, type ReactNode } from "react";

import Header from "./Header";
import SideBar from "./SideBar";

/** Layout trang chủ / profile: Header có nav-bar, SideBar chỉ hiện trên mobile. */
export default function HomeLayout({ children }: { children: ReactNode }) {
  const [stateSideBar, setStateSideBar] = useState(false);
  const toggle = () => setStateSideBar((s) => !s);
  const close = () => setStateSideBar(false);

  return (
    <>
      <Header onToggleSideBar={toggle} navBar />
      <div className="hidden xsm:block">
        <SideBar stateSideBar={stateSideBar} onClose={close} />
      </div>
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </>
  );
}

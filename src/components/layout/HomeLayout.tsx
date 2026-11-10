"use client";

import { useState, type ReactNode } from "react";

import Header from "./Header";
import SideBar from "./SideBar";

/** Layout trang chủ / profile: Header có nav-bar, SideBar chỉ hiện trên mobile. */
export default function HomeLayout({ children }: { children: ReactNode }) {
  const [stateSideBar, setStateSideBar] = useState(false);

  return (
    <>
      <Header onToggleSideBar={() => setStateSideBar((s) => !s)} navBar />
      <div className="hidden xsm:block">
        <SideBar stateSideBar={stateSideBar} />
      </div>
      <main className="flex-1 overflow-auto">{children}</main>
    </>
  );
}

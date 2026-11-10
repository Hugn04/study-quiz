"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";

import { makeStore } from "@/redux/store";

export function StoreProvider({ children }: { children: ReactNode }) {
  // Mỗi cây React một store (tránh dùng chung store giữa các request trên server).
  const [store] = useState(makeStore);
  return <Provider store={store}>{children}</Provider>;
}

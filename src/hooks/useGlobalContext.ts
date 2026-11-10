"use client";

import { useContext } from "react";

import {
  GlobalContext,
  type GlobalContextType,
} from "@/providers/GlobalProvider";

export const useGlobalContext = (): GlobalContextType => {
  const context = useContext(GlobalContext);
  if (!context)
    throw new Error("useGlobalContext must be used within GlobalProvider");
  return context;
};

"use client";

import { useContext } from "react";

import { AuthContext } from "@/providers/AuthProvider";
import type { AuthContextType } from "@/types/auth";

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import type { ReactNode } from "react";
import "react-toastify/dist/ReactToastify.css";

import ENV from "@/configs/env";

import { AuthProvider } from "./AuthProvider";
import { GlobalProvider } from "./GlobalProvider";
import { StoreProvider } from "./StoreProvider";

/** Toàn bộ provider client của app (thứ tự giống main.tsx + App.tsx bản Vite). */
export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <GoogleOAuthProvider clientId={ENV.GOOGLE_CLIENT_ID}>
        <GlobalProvider>
          <AuthProvider>{children}</AuthProvider>
        </GlobalProvider>
      </GoogleOAuthProvider>
    </StoreProvider>
  );
}

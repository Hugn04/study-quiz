"use client";

import { createContext, useState, type ReactNode } from "react";
import { toast, ToastContainer, type ToastOptions } from "react-toastify";

import Button from "@/components/Button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { PopupWarningOptions, ToastPromiseReturn } from "@/types/global";

export interface GlobalContextType {
  showToast: (message: string, props?: ToastOptions) => void;
  toastPromise: (message?: string) => ToastPromiseReturn;
  popupWarning: (options: PopupWarningOptions) => void;
}

export const GlobalContext = createContext<GlobalContextType | undefined>(
  undefined,
);

interface PopupState {
  open: boolean;
  message: ReactNode;
  next: () => void;
  accecpt: () => void;
  cancel: () => void;
  accecptM: string;
  cancelM: string;
}

const noop = () => {};

const showToast = (message: string, props: ToastOptions = {}) => {
  toast.error(message, { autoClose: 2000, ...props });
};

const toastPromise = (message = "Waiting promise..."): ToastPromiseReturn => {
  const toastId = toast.loading(message);
  return {
    success(msg = "success", props: ToastOptions = {}) {
      toast.update(toastId, {
        render: msg,
        type: "success",
        isLoading: false,
        autoClose: 1000,
        ...props,
      });
      return toastId as unknown as number;
    },
    error(msg = "Something went wrong", props: ToastOptions = {}) {
      toast.update(toastId, {
        render: msg,
        type: "error",
        isLoading: false,
        autoClose: 1000,
        ...props,
      });
    },
  };
};

export function GlobalProvider({ children }: { children: ReactNode }) {
  const [popup, setPopup] = useState<PopupState>({
    open: false,
    message: "",
    next: noop,
    accecpt: noop,
    cancel: noop,
    accecptM: "Chấp nhận",
    cancelM: "Hủy",
  });

  const popupWarning = ({
    accecptM = "Chấp nhận",
    cancelM = "Hủy",
    message,
    next = noop,
    accecpt = noop,
    cancel = noop,
  }: PopupWarningOptions) => {
    setPopup({ open: true, message, next, accecpt, cancel, accecptM, cancelM });
  };

  const close = (action?: () => void) => {
    setPopup((prev) => ({ ...prev, open: false }));
    popup.next();
    action?.();
  };

  return (
    <GlobalContext.Provider value={{ showToast, popupWarning, toastPromise }}>
      {children}
      <ToastContainer draggable />
      <Dialog open={popup.open} onOpenChange={(open) => !open && close()}>
        <DialogContent className="w-auto max-w-[90%] gap-4 rounded-[0.3125rem] border-none bg-surface p-4 text-text xsm:w-full">
          <DialogTitle className="sr-only">Thông báo</DialogTitle>
          <div className="pr-6">{popup.message}</div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => close(popup.accecpt)}>
              {popup.accecptM}
            </Button>
            <Button variant="danger" onClick={() => close(popup.cancel)}>
              {popup.cancelM}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </GlobalContext.Provider>
  );
}

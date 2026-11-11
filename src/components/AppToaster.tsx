"use client";

import {
  faCircleCheck,
  faCircleExclamation,
  faCircleInfo,
  faSpinner,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  Slide,
  ToastContainer,
  type CloseButtonProps,
  type IconProps,
} from "react-toastify";

const ICONS = {
  success: faCircleCheck,
  error: faCircleExclamation,
  warning: faTriangleExclamation,
  info: faCircleInfo,
  default: faCircleInfo,
};

// Màu theo loại lấy từ biến `--toast-accent` (khai báo trong globals.css).
const Icon = ({ type, isLoading }: IconProps) => (
  <span className="app-toast-icon">
    <FontAwesomeIcon
      icon={isLoading ? faSpinner : ICONS[type]}
      className={isLoading ? "animate-spin" : undefined}
    />
  </span>
);

function CloseButton({ closeToast }: CloseButtonProps) {
  return (
    <button
      type="button"
      aria-label="Đóng thông báo"
      onClick={closeToast}
      className="app-toast-close"
    >
      <FontAwesomeIcon icon={faXmark} />
    </button>
  );
}

/** ToastContainer dùng chung của app — style ở `.Toastify__*` trong globals.css. */
export default function AppToaster() {
  return (
    <ToastContainer
      position="top-right"
      transition={Slide}
      icon={Icon}
      closeButton={CloseButton}
      autoClose={2500}
      newestOnTop
      limit={4}
      pauseOnFocusLoss={false}
      draggable
    />
  );
}

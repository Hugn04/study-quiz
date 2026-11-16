"use client";

import {
  faCheck,
  faCircleNotch,
  faExclamation,
  faInfo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  cssTransition,
  ToastContainer,
  type CloseButtonProps,
  type IconProps,
} from "react-toastify";

/** Biểu tượng trắng trong vòng tròn màu loại (màu ở `--toast-accent`, globals.css). */
const ICONS = {
  success: faCheck,
  error: faXmark,
  warning: faExclamation,
  info: faInfo,
  default: faInfo,
};

const Icon = ({ type, isLoading }: IconProps) =>
  isLoading ? (
    <span className="app-toast-icon app-toast-icon--loading">
      <FontAwesomeIcon icon={faCircleNotch} className="animate-spin" />
    </span>
  ) : (
    <span className="app-toast-icon">
      <FontAwesomeIcon icon={ICONS[type]} />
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

/** Trượt xuống + phóng nhẹ khi hiện, mờ dần khi tắt (keyframes trong globals.css). */
const Pop = cssTransition({
  enter: "app-toast-enter",
  exit: "app-toast-exit",
  collapseDuration: 200,
});

/**
 * ToastContainer dùng chung: giữa phía trên (dưới header), nhiều toast xếp chồng gọn —
 * rê chuột vào để xòe ra. Style ở `.Toastify__*` / `.app-toast-*` trong globals.css.
 */
export default function AppToaster() {
  return (
    <ToastContainer
      position="top-center"
      transition={Pop}
      icon={Icon}
      closeButton={CloseButton}
      hideProgressBar
      autoClose={2500}
      stacked
      limit={4}
      pauseOnFocusLoss={false}
      draggable="touch"
    />
  );
}

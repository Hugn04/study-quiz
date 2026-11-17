"use client";

import {
  faCheck,
  faCircleNotch,
  faExclamation,
  faInfo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useEffectEvent } from "react";
import {
  cssTransition,
  ToastContainer,
  type CloseButtonProps,
  type IconProps,
  type ToastTransitionProps,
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
const PopBase = cssTransition({
  enter: "app-toast-enter",
  exit: "app-toast-exit",
  collapseDuration: 200,
});

/**
 * Như PopBase nhưng bắt đầu đếm giờ tự tắt NGAY khi toast xuất hiện.
 *
 * Mặc định react-toastify chỉ gọi `playToast` khi animation vào kết thúc (animationend).
 * Toast cập nhật trước lúc đó (vd `toast.loading` → `toast.update` khi request trả về
 * nhanh) bị React ghi đè className → mất class animation, không có animationend → toast
 * đứng yên mãi không tắt.
 */
function Pop(props: ToastTransitionProps) {
  const play = useEffectEvent(() => props.playToast());
  useEffect(() => {
    play();
  }, []);
  return <PopBase {...props} />;
}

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

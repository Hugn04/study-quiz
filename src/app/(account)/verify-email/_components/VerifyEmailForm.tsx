"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { setNavState, useNavState } from "@/hooks/useNavState";

import {
  AuthHeader,
  AuthSwitch,
  getApiErrorMessage,
  SubmitButton,
} from "../../_components/AuthForm";
import OtpBoxes from "./OtpBoxes";

/** State do Login (quên mật khẩu) hoặc Register gửi sang. */
interface VerifyEmailState {
  email?: string;
  name?: string;
  password?: string;
  /** Thời điểm gửi mã (ms) — để đếm ngược đúng cả khi F5. */
  sentAt?: number;
}

const OTP_LENGTH = 6;
/** Backend giữ OTP 5 phút. */
const OTP_TTL = 5 * 60;
/** Chờ bao lâu mới cho gửi lại mã. */
const RESEND_AFTER = 60;

const noopSubscribe = () => () => {};

const formatTime = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Số giây đã trôi qua kể từ `since`, cập nhật mỗi giây. */
function useElapsed(since: number | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return since ? Math.max(0, Math.floor((now - since) / 1000)) : 0;
}

export default function VerifyEmailForm() {
  const state = useNavState<VerifyEmailState>();
  // false trong lượt hydrate (lúc đó useNavState luôn null) → tránh redirect nhầm.
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const { toastPromise } = useGlobalContext();
  const router = useRouter();

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  // State cũ (trước khi có sentAt) → coi như vừa gửi lúc mở trang.
  const [fallbackSentAt] = useState(() => Date.now());
  // Thời điểm bấm "Gửi lại mã" gần nhất (ưu tiên hơn sentAt trong state).
  const [resentAt, setResentAt] = useState<number | null>(null);

  const elapsed = useElapsed(resentAt ?? state?.sentAt ?? fallbackSentAt);

  useEffect(() => {
    if (isClient && !state) router.replace(ROUTES.home);
  }, [isClient, state, router]);

  if (!state) return null;

  const isRegister = !!state.name;
  const remaining = Math.max(0, OTP_TTL - elapsed);
  const expired = remaining === 0;
  const resendIn = Math.max(0, RESEND_AFTER - elapsed);

  const handleOtpChange = (value: string) => {
    setOtp(value);
    if (error) setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    if (otp.length < OTP_LENGTH) {
      setError("Vui lòng nhập đủ 6 số của mã xác thực");
      return;
    }
    if (expired) {
      setError("Mã đã hết hạn, vui lòng gửi lại mã mới");
      return;
    }

    setLoading(true);
    const toastVerify = toastPromise(
      isRegister ? "Đang tạo tài khoản..." : "Đang đặt lại mật khẩu...",
    );
    try {
      const { data } = isRegister
        ? await request.post<string>("auth/register", {
            name: state.name,
            email: state.email,
            password: state.password,
            otp,
          })
        : await request.post<string>("auth/password/reset", {
            email: state.email,
            otp,
          });
      toastVerify.success(
        data ||
          (isRegister
            ? "Tạo tài khoản thành công!"
            : "Mật khẩu mới đã được gửi tới email của bạn!"),
      );
      // Xoá state (chứa mật khẩu) khỏi sessionStorage sau khi dùng xong.
      setNavState(ROUTES.verifyEmail, null);
      router.push(ROUTES.login);
    } catch (err) {
      const message = getApiErrorMessage(err, "Xác thực thất bại!");
      toastVerify.error(message);
      setError(message);
      setOtp("");
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending || resendIn > 0) return;
    setResending(true);
    const toastResend = toastPromise("Đang gửi lại mã...");
    try {
      await request.post(
        isRegister ? "auth/register/otp" : "auth/password/reset/otp",
        { email: state.email },
      );
      toastResend.success("Đã gửi mã mới. Mời bạn kiểm tra email!");
      const sentAt = Date.now();
      // Lưu cả vào sessionStorage để F5 vẫn đếm ngược đúng.
      setNavState(ROUTES.verifyEmail, { ...state, sentAt });
      setResentAt(sentAt);
      setOtp("");
      setError("");
    } catch (err) {
      toastResend.error(getApiErrorMessage(err, "Không gửi lại được mã!"));
    } finally {
      setResending(false);
    }
  };

  return (
    <form
      // POST: lỡ bấm trước khi JS tải xong, form gửi theo cách gốc cũng không đưa
      // mật khẩu lên URL (GET mặc định → lộ trong lịch sử trình duyệt / log server).
      method="post"
      className="flex flex-col px-6 pt-4"
      onSubmit={handleSubmit}
      noValidate
    >
      <AuthHeader
        title={isRegister ? "Xác thực email" : "Lấy lại mật khẩu"}
        description={
          <>
            Nhập mã 6 số vừa được gửi tới{" "}
            <span className="text-sm font-semibold wrap-anywhere text-text">
              {state.email}
            </span>
            .
          </>
        }
      />

      <OtpBoxes
        value={otp}
        onChange={handleOtpChange}
        length={OTP_LENGTH}
        error={!!error}
        disabled={loading}
      />

      <p
        className="mt-2 text-xs leading-4 text-[#e5484d] empty:hidden"
        aria-live="polite"
      >
        {error}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-xs text-text/60">
          {expired ? (
            <span className="text-xs text-[#e5484d]">Mã đã hết hạn</span>
          ) : (
            <>
              Mã hết hạn sau{" "}
              <time className="text-xs font-semibold text-text tabular-nums">
                {formatTime(remaining)}
              </time>
            </>
          )}
        </span>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || resendIn > 0}
          className="cursor-pointer border-none bg-transparent p-0 text-xs font-medium text-primary hover:underline disabled:cursor-default disabled:text-text/40 disabled:no-underline xsm:-my-1.5 xsm:py-1.5 xsm:text-sm"
        >
          {resending
            ? "Đang gửi..."
            : resendIn > 0
              ? `Gửi lại mã (${resendIn}s)`
              : "Gửi lại mã"}
        </button>
      </div>

      <SubmitButton
        loading={loading}
        disabled={resending}
        loadingText="Đang xác thực..."
      >
        {isRegister ? "Xác nhận & tạo tài khoản" : "Xác nhận"}
      </SubmitButton>

      <p className="mt-3 text-center text-xs text-text/50">
        Không thấy email? Hãy kiểm tra cả thư mục Spam.
      </p>

      <AuthSwitch
        question={isRegister ? "Nhập sai email?" : "Nhớ ra mật khẩu?"}
        href={isRegister ? ROUTES.register : ROUTES.login}
        label={isRegister ? "Quay lại đăng ký" : "Đăng nhập"}
      />
    </form>
  );
}

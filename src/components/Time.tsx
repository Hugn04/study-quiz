"use client";

import {
  useEffect,
  useImperativeHandle,
  useState,
  type ReactNode,
  type Ref,
} from "react";

import { cn } from "@/lib/utils";

export type TimeRef = {
  restart: () => void;
  stop: () => void;
  start: (times: number) => void;
  getTime: () => string;
};

type TimeProps = {
  notAlwayRunning?: boolean;
  finishFn?: () => void;
  className?: string;
  /** Số giây ban đầu. */
  time?: number;
  countDown?: boolean;
  children?: ReactNode;
  ref?: Ref<TimeRef>;
};

const getTimeBySec = (seconds: number) => ({
  hours: Math.floor(seconds / 3600),
  minutes: Math.floor((seconds % 3600) / 60),
  seconds: seconds % 60,
});

/**
 * Đồng hồ đếm lên / đếm ngược. Interval do effect quản lý theo `running`
 * (không giữ id interval ngoài React) → an toàn với StrictMode (mount → unmount →
 * mount lại) và không bị chạy 2 interval chồng nhau.
 */
export default function Time({
  notAlwayRunning = false,
  finishFn = () => {},
  className = "",
  time = 0,
  countDown = false,
  children,
  ref,
}: TimeProps) {
  const [seconds, setSeconds] = useState<number>(time);
  const [running, setRunning] = useState(!notAlwayRunning);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((prev) => prev + (countDown ? -1 : 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running, countDown]);

  useEffect(() => {
    if (running && countDown && seconds <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- dừng khi hết giờ
      setRunning(false);
      finishFn();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  useImperativeHandle(ref, () => ({
    restart() {
      setSeconds(time);
      setRunning(true);
    },
    stop() {
      setRunning(false);
    },
    start(times: number) {
      setSeconds(times);
      setRunning(true);
    },
    getTime() {
      const t = getTimeBySec(countDown ? time - seconds : seconds);
      return `${t.hours}:${t.minutes}:${t.seconds}`;
    },
  }));

  const clock = getTimeBySec(seconds);
  return (
    <div className={cn("flex", className)}>
      {children}
      <time className="px-2">
        {clock.hours} : {clock.minutes} : {clock.seconds}
      </time>
    </div>
  );
}

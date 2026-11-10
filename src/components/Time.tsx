"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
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
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
  };

  const handleStart = () => {
    stop();
    intervalRef.current = setInterval(() => {
      setSeconds((prev) => prev + (countDown ? -1 : 1));
    }, 1000);
  };

  useEffect(() => {
    if (!notAlwayRunning) handleStart();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (seconds <= 0 && countDown) {
      stop();
      finishFn();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  useImperativeHandle(ref, () => ({
    restart() {
      setSeconds(time);
      handleStart();
    },
    stop,
    start(times: number) {
      setSeconds(times);
      handleStart();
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

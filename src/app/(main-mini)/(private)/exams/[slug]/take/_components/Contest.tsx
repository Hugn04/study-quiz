"use client";

import { faCopy } from "@fortawesome/free-regular-svg-icons";
import {
  faArrowLeft,
  faArrowRight,
  faChevronUp,
  faCircleCheck,
  faCircleQuestion,
  faCircleXmark,
  faClock,
  faFlagCheckered,
  faHeart,
  faListOl,
  faRotateLeft,
  faRotateRight,
  faSquarePollVertical,
  faThumbsUp,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import Time, { type TimeRef } from "@/components/Time";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import ENV from "@/configs/env";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useNavState } from "@/hooks/useNavState";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  changeQuestion,
  goToQuestion,
  scoreOf,
  setPartQuestions,
  setTimeSkipQuestion,
} from "@/redux/slices/contestSlice";
import type { Contest as ContestData, Example } from "@/types/exam";
import copyTextToClipboard from "@/utils/copyTextToClipboard";
import extractExample from "@/utils/extractExample";
import getExampleRetry from "@/utils/getExampleRetry";
import shuffleExample from "@/utils/shuffleExample";
import {
  isCountableAttempt,
  type AttemptEndReason,
} from "@/utils/attemptRules";

import CardContest from "./CardContest";
import PopupFinally from "./PopupFinally";
import QuestionNav from "./QuestionNav";

/** State gửi từ PopupStart (trang preview) qua setNavState. */
export type ContestNavState = {
  isQuestionShuffle?: boolean;
  isAnswerShuffle?: boolean;
};

/** Tự chuyển sang câu sau khi trả lời (giây; 0 = tắt). */
const delayOptions = [
  { name: "Tắt", value: 0 },
  { name: "1s", value: 1 },
  { name: "2s", value: 2 },
];

const panel =
  "rounded-2xl border border-solid border-disable bg-surface text-text shadow-app";

const actionBtn =
  "flex h-10 w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border-none px-4 text-sm font-semibold transition-[filter,background-color] disabled:cursor-not-allowed disabled:opacity-40 xsm:h-12";

function IconAction({
  label,
  active,
  activeClass,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  activeClass?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-text/70 transition-colors hover:bg-theme hover:text-text xsm:h-9 xsm:w-9 xsm:text-sm",
          active && activeClass,
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}

function ContestSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[78rem] animate-pulse flex-col gap-5 px-6 py-5 xsm:px-3">
      <div className="h-[4.5rem] rounded-2xl bg-disable/50" />
      <div className="flex gap-5">
        <div className="h-[28rem] flex-1 rounded-2xl bg-disable/50" />
        <div className="h-[28rem] w-[20rem] rounded-2xl bg-disable/50 xsm:hidden" />
      </div>
    </div>
  );
}

export default function Contest() {
  const state = useNavState<ContestNavState>();
  const { isQuestionShuffle, isAnswerShuffle } = state ?? {};
  const dispatch = useAppDispatch();
  const partQuestions = useAppSelector((s) => s.contest.partQuestions);
  const result = useAppSelector((s) => s.contest.result);
  const currentPart = useAppSelector((s) => s.contest.currentPart);
  const currentQuestion = useAppSelector((s) => s.contest.currentQuestion);
  const delayNext = useAppSelector((s) => s.contest.timeSkipQuestion);
  const numQuestion = useAppSelector((s) => s.contest.numQuestion);
  const totalPoints = useAppSelector((s) => s.contest.totalPoints);
  const score = scoreOf({ result, totalPoints });
  const answeredCount = result.correct + result.wrong;
  const unanswered = Math.max(0, numQuestion - answeredCount);
  /** Có câu sai / chưa làm → "Làm lại câu sai" mới có ý nghĩa. */
  const hasWrong = partQuestions.some((part) =>
    part.questions.some((q) => q.correct !== true),
  );

  const [isLoading, setIsloading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [example, setExample] = useState<Example>();
  const searchParams = useSearchParams();
  const { slug } = useParams<{ slug: string }>();
  const timeRef = useRef<TimeRef>(null);
  /** Vé bắt đầu làm bài từ server (gửi kèm khi nộp — xem AttemptToken ở backend). */
  const attemptTokenRef = useRef<string | undefined>(undefined);

  const [isLike, setIsLike] = useState(false);
  const [isHeart, setIsHeart] = useState(false);

  /** Nộp bài sớm (còn câu chưa làm). Làm hết đề thì tự kết thúc. */
  const [submittedEarly, setSubmittedEarly] = useState(false);
  /** Đã đóng bảng kết quả để xem lại bài (mở lại bằng "Xem kết quả"). */
  const [resultDismissed, setResultDismissed] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  /** Vòng "Làm lại câu sai": chỉ để ôn, không tính lượt thi. */
  const [isRetryRound, setIsRetryRound] = useState(false);

  const finished = numQuestion > 0 && answeredCount === numQuestion;
  const ended = finished || submittedEarly;
  const resultOpen = ended && !resultDismissed;

  /*
   * Lượt thi (attempt). Thế nào là 1 lượt: xem utils/attemptRules (backend kiểm tra lại):
   *  - làm hết đề → "finished", luôn tính;
   *  - bấm Nộp bài → "submitted", tính nếu đã làm ≥ 1 câu;
   *  - bỏ dở (rời trang / tải lại / Làm lại khi chưa xong) → "left", chỉ tính khi đã làm
   *    ≥ nửa đề (tối đa 20 câu) — mở đề làm vài câu rồi thoát không thành lượt rác.
   * Vòng "Làm lại câu sai" chỉ để ôn → không gửi.
   * Mỗi lượt có `key` (uuid) gửi kèm → gửi lại (lỗi mạng, beacon lúc rời trang) không ghi trùng.
   */
  const attempt = useRef({
    key: "",
    submitted: false,
    retryRound: false,
    startedAt: 0,
    /** Cách kết thúc đã chốt (nộp lỗi mạng → gửi lại lúc rời trang vẫn giữ đúng lý do). */
    endReason: null as AttemptEndReason | null,
  });
  /** Trạng thái mới nhất cho handler rời trang (closure của effect không thấy state mới). */
  const latest = useRef({
    slug: "",
    partQuestions,
    result,
    totalPoints,
    numQuestion,
  });
  useEffect(() => {
    latest.current = {
      slug: example?.slug ?? "",
      partQuestions,
      result,
      totalPoints,
      numQuestion,
    };
  });

  const newAttempt = (retryRound = false) => {
    attempt.current = {
      key: crypto.randomUUID(),
      submitted: false,
      retryRound,
      startedAt: Date.now(),
      endReason: null,
    };
  };

  /** Đang làm dở lượt tính điểm (đã trả lời ≥ 1 câu, chưa gửi) → hỏi trước khi rời trang. */
  const attemptInProgress = () => {
    const { result: r } = latest.current;
    return (
      !attempt.current.submitted &&
      !attempt.current.retryRound &&
      r.correct + r.wrong > 0
    );
  };

  /**
   * Gửi lượt hiện tại (tối đa 1 lần / lượt) nếu đủ điều kiện tính lượt thi.
   * `reason` = cách kết thúc; `beacon` = đang rời trang (sendBeacon sống sót khi đóng tab).
   */
  const submitAttempt = (reason: AttemptEndReason, beacon = false) => {
    const {
      slug,
      partQuestions: parts,
      result: r,
      totalPoints: total,
      numQuestion: num,
    } = latest.current;
    const current = attempt.current;
    if (!slug || !current.key || current.submitted || current.retryRound) {
      return;
    }
    // Đã chốt kết thúc trước đó (nộp nhưng lỗi mạng) → giữ lý do đó khi gửi lại.
    const endReason = current.endReason ?? reason;
    if (!isCountableAttempt(endReason, r.correct + r.wrong, num)) return;
    current.endReason = endReason;
    current.submitted = true;

    const payload = {
      client_key: current.key,
      attempt_token: attemptTokenRef.current,
      end_reason: endReason,
      score: scoreOf({ result: r, totalPoints: total }),
      earned_points: r.earned,
      total_points: total,
      correct_count: r.correct,
      wrong_count: r.wrong,
      unanswered_count: Math.max(0, num - r.correct - r.wrong),
      duration_seconds: current.startedAt
        ? Math.round((Date.now() - current.startedAt) / 1000)
        : null,
      answers: parts.flatMap((part) =>
        part.questions
          .filter((q) => q.correct !== undefined)
          .map((q) => ({
            question_id: q.id ?? null,
            response: q.response,
            correct: q.correct,
            // id đáp án theo thứ tự đang hiển thị (có thể đã xáo) → server quy `response` về id.
            answer_ids: q.answers.map((a) => a.id),
          })),
      ),
    };
    const path = `examples/${slug}/attempts`;
    if (beacon) {
      // Cùng tên miền (proxy /api) → sendBeacon gửi kèm cookie đăng nhập.
      navigator.sendBeacon(
        `${ENV.CLIENT_API_URL}/${path}`,
        new Blob([JSON.stringify(payload)], { type: "text/plain" }),
      );
      return;
    }
    request.post(path, payload).catch((error) => {
      // Server từ chối (422 không đủ điều kiện, 404…) → thôi. Lỗi mạng / 5xx / 429 → mở lại
      // để gửi lần nữa lúc rời trang (cùng `key` nên không bị ghi trùng).
      const status = error?.response?.status;
      if (!status || status >= 500 || status === 429) {
        if (attempt.current === current) current.submitted = false;
      }
    });
  };

  /** Bắt đầu vòng mới: mở lại bài, đồng hồ chạy lại từ 0. */
  const resetRound = (retryRound: boolean) => {
    newAttempt(retryRound);
    setIsRetryRound(retryRound);
    setSubmittedEarly(false);
    setResultDismissed(false);
    setConfirmSubmit(false);
    setNavOpen(false);
    timeRef.current?.restart();
  };

  const fetchExample = () => request.get<ContestData>(`examples/${slug}`);

  const applyExample = (data: ContestData) => {
    attemptTokenRef.current = data.attempt_token;
    const newExample = extractExample(data);
    setExample(newExample);
    // Luôn chuẩn bị đề (kể cả khi tắt xáo trộn): sắp xếp / ghép cặp cần `order`.
    dispatch(
      setPartQuestions(
        shuffleExample(
          [...(data.question ?? [])],
          !!isQuestionShuffle,
          !!isAnswerShuffle,
        ),
      ),
    );
    if (isLoading) {
      setIsLike(!!newExample.user_action.like);
      setIsHeart(!!newExample.user_action.favorited);
    }
    setLoadError(false);
    setIsloading(false);
  };

  useEffect(() => {
    fetchExample()
      .then(({ data }) => {
        applyExample(data);
        // Tải lại đề khi đang mở (đổi query / đề) → bắt đầu vòng mới cho khớp đề mới.
        if (!isLoading) {
          submitAttempt("left");
          resetRound(false);
        }
      })
      .catch((error) => {
        console.log(error);
        setLoadError(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch khi đổi đề / query
  }, [searchParams, slug]);

  // Đề tải xong (lúc <Time> vừa render) → bắt đầu lượt + đếm giờ.
  useEffect(() => {
    if (isLoading) return;
    timeRef.current?.start(0);
    newAttempt();
  }, [isLoading]);

  // Kết thúc (làm hết / nộp bài) → dừng giờ, gửi lượt thi ngay.
  useEffect(() => {
    if (!ended) return;
    timeRef.current?.stop();
    submitAttempt(finished ? "finished" : "submitted");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ khi vừa kết thúc
  }, [ended]);

  // Rời trang (đóng tab / F5) hoặc điều hướng trong app khi đang làm dở → gửi bằng beacon.
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!attemptInProgress()) return; // chưa làm câu nào / đã nộp → không hỏi
      event.preventDefault();
      event.returnValue = "";
    };
    const handlePageHide = () => submitAttempt("left", true);

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      submitAttempt("left", true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
    // Đăng ký 1 lần; state mới nhất đọc qua ref `latest` / `attempt`.
  }, []);

  /** "Làm lại từ đầu": lượt mới, tải lại đề (xáo trộn lại nếu có bật). */
  const handleRetry = () => {
    submitAttempt("left"); // đã nộp thì bỏ qua; đang dở → tính nếu làm đủ nhiều
    fetchExample()
      .then(({ data }) => {
        applyExample(data);
        resetRound(false);
      })
      .catch((error) => console.log(error));
  };

  /** "Làm lại câu sai": chỉ câu sai + chưa làm, không tính lượt thi. */
  const handleRetryWrong = () => {
    const retry = getExampleRetry(partQuestions);
    if (retry.length === 0) return;
    submitAttempt("left"); // phòng khi lượt chính chưa gửi
    dispatch(setPartQuestions(retry));
    resetRound(true);
  };

  const handleSubmitClick = () => {
    if (unanswered > 0) setConfirmSubmit(true);
    else setSubmittedEarly(true);
  };

  const toggleLike = () => {
    request
      .put(`examples/${example?.slug}/like`, { like: !isLike })
      .then(({ data }) => {
        setIsLike(data.like);
        setExample((prev) =>
          prev ? { ...prev, count_like: data.count_like } : prev,
        );
      })
      .catch(() => {});
  };

  const toggleFavorite = () => {
    request
      .put(`examples/${example?.slug}/favorite`, { favorited: !isHeart })
      .then(({ data }) => setIsHeart(data.favorited))
      .catch(() => {});
  };

  if (loadError && isLoading) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-3 px-6 py-24 text-center text-text">
        <FontAwesomeIcon
          icon={faCircleQuestion}
          className="text-4xl text-text/30"
        />
        <p className="text-lg font-semibold">Không tải được đề thi</p>
        <p className="text-sm text-text/60">
          Đề có thể đã bị xoá hoặc đường dẫn không đúng.
        </p>
        <Link
          href={ROUTES.exams}
          className="mt-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          Về danh sách đề
        </Link>
      </div>
    );
  }

  if (isLoading) return <ContestSkeleton />;

  const position = (() => {
    let n = 0;
    for (let p = 0; p < currentPart; p++)
      n += partQuestions[p].questions.length;
    return n + currentQuestion + 1;
  })();
  const isFirst = position === 1;
  const isLast = position >= numQuestion;
  const pct = (n: number) => (numQuestion ? (n / numQuestion) * 100 : 0);

  const sidePanel = (
    <>
      <QuestionNav
        partQuestions={partQuestions}
        currentPart={currentPart}
        currentQuestion={currentQuestion}
        onSelect={(part, question) => {
          dispatch(goToQuestion({ part, question }));
          setNavOpen(false);
        }}
        className="min-h-0 flex-1"
      />

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-solid border-disable pt-4">
        <span id="auto-next-label" className="text-sm text-text/70">
          Tự chuyển câu
        </span>
        <div
          role="radiogroup"
          aria-labelledby="auto-next-label"
          className="flex rounded-lg bg-theme p-0.5"
        >
          {delayOptions.map((d) => (
            <button
              key={d.value}
              type="button"
              role="radio"
              aria-checked={delayNext === d.value}
              onClick={() => dispatch(setTimeSkipQuestion(d.value))}
              className={cn(
                "h-8 cursor-pointer touch-manipulation rounded-md px-3 text-xs font-semibold text-text/60 transition-colors hover:text-text xsm:h-9",
                delayNext === d.value && "bg-surface text-text shadow-sm",
              )}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {ended ? (
          <>
            <button
              type="button"
              onClick={() => {
                // Mobile: đóng sheet mục lục trước, tránh dialog chồng dialog.
                setNavOpen(false);
                setResultDismissed(false);
              }}
              className={cn(
                actionBtn,
                "bg-primary text-white hover:brightness-95",
              )}
            >
              <FontAwesomeIcon icon={faSquarePollVertical} />
              Xem kết quả
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  // Mobile: đóng sheet mục lục trước, tránh dialog chồng dialog.
                  setNavOpen(false);
                  handleRetryWrong();
                }}
                disabled={!hasWrong}
                className={cn(
                  actionBtn,
                  "bg-theme text-text hover:brightness-95",
                )}
              >
                <FontAwesomeIcon icon={faRotateLeft} />
                Câu sai
              </button>
              <button
                type="button"
                onClick={() => {
                  // Mobile: đóng sheet mục lục trước, tránh dialog chồng dialog.
                  setNavOpen(false);
                  handleRetry();
                }}
                className={cn(
                  actionBtn,
                  "bg-theme text-text hover:brightness-95",
                )}
              >
                <FontAwesomeIcon icon={faRotateRight} />
                Làm lại
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              // Mobile: đóng sheet mục lục trước, tránh dialog chồng dialog.
              setNavOpen(false);
              handleSubmitClick();
            }}
            disabled={answeredCount === 0}
            className={cn(
              actionBtn,
              "bg-primary text-white hover:brightness-95",
            )}
          >
            <FontAwesomeIcon icon={faFlagCheckered} />
            Nộp bài
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="mx-auto flex w-full max-w-[78rem] flex-col gap-5 px-6 py-5 text-text xsm:gap-3 xsm:px-3 xsm:py-3">
      {/*
       * 2 cột: trái = thanh làm bài + câu hỏi; phải = mục lục cao đúng 1 màn (từ đỉnh tới
       * đáy vùng nội dung, dính khi cuộn) — lưới số câu tự cuộn bên trong, phần chú thích /
       * tự chuyển câu / nút nộp luôn ở đáy.
       */}
      <div className="flex items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-5 xsm:gap-3">
          {/* Thanh làm bài: quay lại · tên đề · kết quả tạm · thao tác; tiến độ ở mép dưới. */}
          <header className={cn(panel, "overflow-hidden")}>
            <div className="flex items-center gap-3 px-4 py-3 xsm:flex-wrap xsm:gap-2 xsm:px-3">
              <Tooltip content="Về trang đề" side="bottom">
                <Link
                  href={ROUTES.examDetail(example?.slug ?? slug)}
                  aria-label="Về trang đề"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text/70 transition-colors hover:bg-theme hover:text-text xsm:h-9 xsm:w-9"
                >
                  <FontAwesomeIcon icon={faArrowLeft} />
                </Link>
              </Tooltip>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-lg font-bold xsm:text-base">
                  {example?.name}
                </h1>
                <p className="text-xs text-text/60 tabular-nums">
                  {isRetryRound && "Ôn lại câu sai · "}Đã làm{" "}
                  <b className="text-xs text-text">
                    {answeredCount}/{numQuestion}
                  </b>{" "}
                  câu
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 xsm:order-last xsm:w-full">
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  <FontAwesomeIcon icon={faCircleCheck} className="text-xs" />
                  <span className="tabular-nums">{result.correct}</span>
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400">
                  <FontAwesomeIcon icon={faCircleXmark} className="text-xs" />
                  <span className="tabular-nums">{result.wrong}</span>
                </span>
                <Time
                  time={0}
                  ref={timeRef}
                  countDown={false}
                  notAlwayRunning
                  className="gap-1.5 rounded-full bg-theme px-3 py-1.5 text-sm font-semibold tabular-nums xsm:ml-auto"
                >
                  <FontAwesomeIcon
                    icon={faClock}
                    className="text-xs text-text/60"
                  />
                </Time>
              </div>

              <span
                aria-hidden
                className="h-6 w-px shrink-0 bg-disable xsm:hidden"
              />
              <div className="flex shrink-0 items-center gap-1">
                <IconAction
                  label="Sao chép liên kết"
                  onClick={() =>
                    copyTextToClipboard(
                      `${ENV.DOMAIN}${ROUTES.examDetail(example?.slug ?? slug)}`,
                    )
                  }
                >
                  <FontAwesomeIcon icon={faCopy} />
                </IconAction>
                <IconAction
                  label={isLike ? "Bỏ thích" : "Thích"}
                  active={isLike}
                  activeClass="bg-sky-500/10 text-sky-500 hover:bg-sky-500/15 hover:text-sky-500"
                  onClick={toggleLike}
                >
                  <FontAwesomeIcon icon={faThumbsUp} />
                </IconAction>
                <IconAction
                  label={isHeart ? "Bỏ yêu thích" : "Yêu thích"}
                  active={isHeart}
                  activeClass="bg-rose-500/10 text-rose-500 hover:bg-rose-500/15 hover:text-rose-500"
                  onClick={toggleFavorite}
                >
                  <FontAwesomeIcon icon={faHeart} />
                </IconAction>
              </div>
            </div>
            {/* Tiến độ: xanh = đúng, đỏ = sai, phần còn lại = chưa làm. */}
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={numQuestion}
              aria-valuenow={answeredCount}
              aria-label="Tiến độ làm bài"
              className="flex h-1.5 bg-disable/60"
            >
              <div
                className="h-full bg-emerald-500 transition-[width] duration-300"
                style={{ width: `${pct(result.correct)}%` }}
              />
              <div
                className="h-full bg-rose-500 transition-[width] duration-300"
                style={{ width: `${pct(result.wrong)}%` }}
              />
            </div>
          </header>

          {isRetryRound && (
            <div className="flex items-center gap-2 rounded-xl border border-solid border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">
              <FontAwesomeIcon icon={faRotateLeft} className="text-amber-500" />
              <span>
                Đang ôn lại câu sai — vòng này chỉ để luyện tập, không tính vào
                lượt thi.
              </span>
            </div>
          )}
          {ended && !resultOpen && (
            <div className="flex items-center gap-2 rounded-xl border border-solid border-primary/40 bg-primary/8 px-4 py-2.5 text-sm">
              <FontAwesomeIcon
                icon={faFlagCheckered}
                className="text-primary"
              />
              <span className="flex-1">
                Đã nộp bài — đang xem lại. Điểm: <b>{score}</b>/10
              </span>
              <button
                type="button"
                onClick={() => setResultDismissed(false)}
                className="cursor-pointer font-semibold text-primary hover:underline"
              >
                Xem kết quả
              </button>
            </div>
          )}

          <CardContest locked={ended} slug={example?.slug} />
        </div>
        <aside
          className={cn(
            panel,
            // 2.5rem = lề trên + dưới của trang (py-5); --header-bottom gồm cả thanh thông báo.
            "sticky top-[calc(var(--sticky-top)+1.25rem)] flex h-[calc(100dvh-var(--header-bottom)-2.5rem)] min-h-[24rem] w-[20rem] shrink-0 flex-col p-5 xsm:hidden",
          )}
        >
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <FontAwesomeIcon icon={faListOl} className="text-sm text-primary" />
            Mục lục
          </h2>
          {sidePanel}
        </aside>
      </div>

      {/* Mobile: thanh điều hướng dính đáy + mục lục dạng sheet */}
      <div className="sticky bottom-0 z-(--z-sticky) -mx-3 hidden items-center gap-2 border-t border-solid border-disable bg-surface px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-0.25rem_1rem_rgba(0,0,0,0.08)] xsm:flex">
        <button
          type="button"
          aria-label="Câu trước"
          disabled={isFirst}
          onClick={() => dispatch(changeQuestion("prev"))}
          className="flex h-12 w-12 shrink-0 touch-manipulation items-center justify-center rounded-xl bg-theme disabled:opacity-40"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
        </button>
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          className="flex h-12 min-w-0 flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl border border-solid border-disable font-semibold"
        >
          <FontAwesomeIcon
            icon={faChevronUp}
            className="text-xs text-text/50"
          />
          <span className="tabular-nums">
            Câu {position}/{numQuestion}
          </span>
        </button>
        <button
          type="button"
          aria-label="Câu sau"
          disabled={isLast}
          onClick={() => dispatch(changeQuestion("next"))}
          className="flex h-12 w-12 shrink-0 touch-manipulation items-center justify-center rounded-xl bg-primary text-white disabled:opacity-40"
        >
          <FontAwesomeIcon icon={faArrowRight} />
        </button>
      </div>
      {/* Không bao giờ mở cùng lúc với bảng kết quả (vd làm xong câu cuối khi đang mở sheet). */}
      <Dialog open={navOpen && !resultOpen} onOpenChange={setNavOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-none flex-col gap-0 rounded-2xl border-disable bg-surface p-4 text-text sm:hidden"
        >
          <DialogTitle className="mb-3 flex items-center gap-2 text-base font-semibold">
            <FontAwesomeIcon icon={faListOl} className="text-sm text-primary" />
            Mục lục
          </DialogTitle>
          {sidePanel}
        </DialogContent>
      </Dialog>

      {/* Xác nhận nộp khi còn câu chưa làm */}
      <Dialog open={confirmSubmit} onOpenChange={setConfirmSubmit}>
        <DialogContent className="w-[26rem] max-w-[calc(100%-1.5rem)] gap-4 rounded-2xl border-disable bg-surface p-6 text-text xsm:p-5">
          <DialogTitle className="text-lg font-semibold">
            Nộp bài ngay?
          </DialogTitle>
          <p className="text-sm text-text/70">
            Bạn còn <b className="text-text">{unanswered}</b> câu chưa làm. Các
            câu này sẽ tính là chưa trả lời và không làm tiếp được nữa.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirmSubmit(false)}
              className={cn(
                actionBtn,
                "bg-theme text-text hover:brightness-95",
              )}
            >
              Làm tiếp
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmSubmit(false);
                setSubmittedEarly(true);
              }}
              className={cn(
                actionBtn,
                "bg-primary text-white hover:brightness-95",
              )}
            >
              Nộp bài
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {resultOpen && (
        <PopupFinally
          partQuestions={partQuestions}
          score={score}
          retryRound={isRetryRound}
          canRetryWrong={hasWrong}
          examName={example?.name ?? ""}
          getTime={() => timeRef.current?.getTime() ?? ""}
          onClose={() => setResultDismissed(true)}
          handleRetry={handleRetry}
          handleRetryWrong={handleRetryWrong}
        />
      )}
    </div>
  );
}

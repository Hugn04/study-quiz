"use client";

import { faCopy } from "@fortawesome/free-regular-svg-icons";
import {
  faBookOpen,
  faChartColumn,
  faHeart,
  faThumbsUp,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import Select from "@/components/Select";
import Time, { type TimeRef } from "@/components/Time";
import { Tooltip } from "@/components/ui/tooltip";
import ENV from "@/configs/env";
import ROUTES from "@/configs/routes";
import IMAGES from "@/configs/images";
import request from "@/fetches/request";
import { useNavState } from "@/hooks/useNavState";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  changePart,
  changeQuestion,
  scoreOf,
  setPartQuestions,
  setTimeSkipQuestion,
} from "@/redux/slices/contestSlice";
import type { Contest as ContestData, Example } from "@/types/exam";
import copyTextToClipboard from "@/utils/copyTextToClipboard";
import extractExample from "@/utils/extractExample";
import getExampleRetry from "@/utils/getExampleRetry";
import shuffleExample from "@/utils/shuffleExample";

import CardContest from "./CardContest";
import PopupFinally from "./PopupFinally";

/** State gửi từ PopupStart (trang preview) qua setNavState. */
export type ContestNavState = {
  isQuestionShuffle?: boolean;
  isAnswerShuffle?: boolean;
  test?: boolean;
};

const delayOptions = [
  { name: "Không tự động", value: 0 },
  { name: "1s", value: 1 },
  { name: "2s", value: 2 },
];

const box =
  "my-4 mr-4 ml-0 h-auto rounded-2xl bg-surface p-4 text-text shadow-[rgba(0,0,0,0.04)_0_0.625rem_0.625rem_0.25rem] xsm:mr-0 xsm:w-full";

/** Cuộn phần tử vào giữa khung cuộn chứa nó (không kéo cả trang theo). */
const scrollToCenter = (el?: HTMLElement | null) => {
  const container = el?.parentElement;
  if (!el || !container) return;
  const item = el.getBoundingClientRect();
  const view = container.getBoundingClientRect();
  container.scrollBy({
    left: item.left - view.left - (view.width - item.width) / 2,
    top: item.top - view.top - (view.height - item.height) / 2,
    behavior: "smooth",
  });
};

export default function Contest() {
  const state = useNavState<ContestNavState>();
  const [isLoading, setIsloading] = useState(true);
  const { isQuestionShuffle, isAnswerShuffle, test } = state ?? {
    isQuestionShuffle: false,
    isAnswerShuffle: false,
  };
  const dispatch = useAppDispatch();
  const partQuestions = useAppSelector((s) => s.contest.partQuestions);
  const result = useAppSelector((s) => s.contest.result);
  const curentPart = useAppSelector((s) => s.contest.currentPart);
  const currentQuestion = useAppSelector((s) => s.contest.currentQuestion);
  const delayNext = useAppSelector((s) => s.contest.timeSkipQuestion);
  const numQuestion = useAppSelector((s) => s.contest.numQuestion);
  const totalPoints = useAppSelector((s) => s.contest.totalPoints);
  const score = scoreOf({ result, totalPoints });
  /** Có câu sai → "Làm lại câu sai" mới có ý nghĩa (getRetryParts không rỗng). */
  const hasWrong = partQuestions.some((part) =>
    part.questions.some((q) => q.correct === false),
  );
  const [example, setExample] = useState<Example>();
  const searchParams = useSearchParams();
  const { subject } = useParams<{ subject: string }>();
  const buttonRefs = useRef<(HTMLButtonElement | HTMLAnchorElement)[]>([]);
  const partRefs = useRef<(HTMLButtonElement | HTMLAnchorElement)[]>([]);
  const timeRef = useRef<TimeRef>(null);

  const [isLike, setIsLike] = useState(false);
  const [isHeart, setIsHeart] = useState(false);

  /*
   * Lượt thi (attempt): gửi lên server khi làm xong, hoặc khi rời trang mà đã trả lời
   * ≥ 1 câu. Mở đề rồi thoát ngay → không ghi gì. Vòng "Làm lại câu sai" chỉ để ôn,
   * không tính lượt (điểm chỉ trên các câu làm lại).
   */
  const attempt = useRef({ submitted: false, retryRound: false, startedAt: 0 });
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

  const newAttempt = () => {
    attempt.current = {
      submitted: false,
      retryRound: false,
      startedAt: Date.now(),
    };
  };

  /** Đang làm dở lượt tính điểm (đã trả lời ≥ 1 câu, chưa gửi). */
  const attemptInProgress = () => {
    const { result: r } = latest.current;
    return (
      !attempt.current.submitted &&
      !attempt.current.retryRound &&
      r.correct + r.wrong > 0
    );
  };

  /** Gửi lượt thi hiện tại (1 lần / lượt). `beacon` = đang rời trang. */
  const submitAttempt = (beacon = false) => {
    const {
      slug,
      partQuestions: parts,
      result: r,
      totalPoints: total,
      numQuestion: num,
    } = latest.current;
    if (!slug || !attemptInProgress()) return;
    attempt.current.submitted = true;

    const payload = {
      score: scoreOf({ result: r, totalPoints: total }),
      earned_points: r.earned,
      total_points: total,
      correct_count: r.correct,
      wrong_count: r.wrong,
      unanswered_count: Math.max(0, num - r.correct - r.wrong),
      duration_seconds: attempt.current.startedAt
        ? Math.round((Date.now() - attempt.current.startedAt) / 1000)
        : null,
      answers: parts.flatMap((part) =>
        part.questions
          .filter((q) => q.correct !== undefined)
          .map((q) => ({
            question_id: q.id ?? null,
            response: q.response,
            correct: q.correct,
          })),
      ),
    };
    const path = `examples/${slug}/attempts`;
    if (beacon) {
      // text/plain → không cần preflight CORS; sendBeacon gửi kèm cookie đăng nhập.
      navigator.sendBeacon(
        `${ENV.API_URL}${path}`,
        new Blob([JSON.stringify(payload)], { type: "text/plain" }),
      );
    } else {
      request.post(path, payload).catch((error) => {
        console.log(error);
        attempt.current.submitted = false; // lỗi mạng → thử lại khi rời trang
      });
    }
  };

  /** Làm lại câu sai (+ câu chưa làm). Trả về false khi không còn câu nào để làm lại. */
  const retryExampleFalse = () => {
    const retry = getExampleRetry(partQuestions);
    if (retry.length === 0) return false;
    submitAttempt(); // phòng khi lượt chính chưa gửi
    attempt.current.retryRound = true;
    dispatch(setPartQuestions(retry));
    return true;
  };

  const fetchExample = () => request.get<ContestData>(`examples/${subject}`);

  const applyExample = (data: ContestData) => {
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
    // Bản cũ chỉ đồng bộ like/favorite 1 lần khi tải xong lần đầu.
    if (isLoading) {
      setIsLike(!!newExample.user_action.like);
      setIsHeart(!!newExample.user_action.favorited);
    }
    setIsloading(false);
  };

  const handleGetExample = () => {
    fetchExample()
      .then(({ data }) => applyExample(data))
      .catch((error) => console.log(error));
  };

  // Bắt đầu đếm giờ khi trang tải xong (lúc <Time> vừa được render).
  useEffect(() => {
    if (timeRef.current) {
      let time = 0;
      if (test) {
        time = (example?.credits ?? 0) * 15 * 60;
      }
      timeRef.current.start(time);
    }
    if (!isLoading) newAttempt();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- giữ đúng logic cũ: chỉ chạy khi isLoading đổi
  }, [isLoading]);

  useEffect(() => {
    fetchExample()
      .then(({ data }) => applyExample(data))
      .catch((error) => console.log(error));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch khi đổi đề / query như bản cũ
  }, [searchParams, subject]);

  const handleTimeOut = () => {
    // Bản cũ: mở PopupTimeout khi hết giờ mà chưa làm xong (đang tắt).
  };

  /** "Làm lại bài thi": lượt mới (lượt trước đã gửi khi làm xong). */
  const handleRetry = () => {
    submitAttempt();
    newAttempt();
    handleGetExample();
    timeRef?.current?.restart();
  };

  // Làm xong toàn bộ đề → gửi lượt thi ngay (không đợi rời trang).
  const finished =
    numQuestion > 0 && result.correct + result.wrong === numQuestion;
  useEffect(() => {
    if (finished) submitAttempt();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ khi vừa làm xong
  }, [finished]);

  // Rời trang (đóng tab / F5) hoặc điều hướng trong app khi đang làm dở → gửi bằng beacon.
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!attemptInProgress()) return; // chưa làm câu nào / đã nộp → không hỏi
      event.preventDefault();
      event.returnValue = "";
    };
    const handlePageHide = () => submitAttempt(true);

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      submitAttempt(true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- đăng ký 1 lần, đọc state qua ref
  }, []);

  useEffect(() => {
    scrollToCenter(buttonRefs.current[currentQuestion]);
  }, [currentQuestion]);

  useEffect(() => {
    scrollToCenter(partRefs.current[curentPart]);
  }, [curentPart]);

  if (isLoading) {
    return <div></div>;
  }

  return (
    <div className="flex w-full justify-around pl-4 xsm:flex-col xsm:p-0">
      {/* Thông tin đề (mobile: xếp sau khu vực thi) */}
      <div className="xsm:order-3">
        <div className={cn(box, "h-[18.25rem] w-[17.875rem] xsm:h-auto")}>
          <h1 className="font-bold wrap-break-word">{example?.name}</h1>
          <div className="mt-2.5 flex items-center">
            <Avatar
              url={example?.user.avatar ?? ""}
              size={34}
              frameUrl={example?.user.role === "admin" ? IMAGES.frame : ""}
            />
            <p className="mx-2.5 min-w-0 wrap-break-word">
              {example?.user.name}
            </p>
          </div>
          <div className="my-2.5 flex [&_*]:text-sm [&>div]:mr-4 [&>div]:flex [&_p]:pl-[0.1875rem]">
            <div>
              <FontAwesomeIcon icon={faChartColumn} />
              <p>{example?.num_question}</p>
            </div>
            <div>
              <FontAwesomeIcon icon={faChartColumn} />
              <p>{example?.count_test}</p>
            </div>
            <div>
              <FontAwesomeIcon icon={faChartColumn} />
              <p>{example?.count_like}</p>
            </div>
          </div>
          <hr />
          <div className="mt-2.5">
            <p className="text-sm font-normal">Thời gian làm bài thi:</p>
            <Time
              time={0}
              ref={timeRef}
              countDown={false}
              notAlwayRunning
              finishFn={handleTimeOut}
              className="mt-1 text-lg font-bold"
            />
          </div>
          <div>
            <div className="my-2">
              <Select<{ name: string; value: number }>
                items={delayOptions}
                defaultValue={delayOptions[delayNext]}
                title="Tự động chuyển câu"
                render={(d) => d.name}
                onSelect={(e) => {
                  if (e) dispatch(setTimeSkipQuestion(e.value));
                }}
                filter={(items, search) =>
                  items.filter((i) =>
                    i.name.toLowerCase().includes(search.toLowerCase()),
                  )
                }
                placeholder="Chuyển câu hỏi sau"
              />
            </div>
            <hr />
            <div className="flex h-[4.125rem] items-center justify-between p-2">
              <Button
                icon={faCopy}
                onClick={() => {
                  copyTextToClipboard(
                    `${ENV.DOMAIN}${ROUTES.previewExample(example?.slug ?? subject)}`,
                  );
                }}
                iconColor="var(--text-color)"
              />
              <div className="flex">
                {/* span bọc Button: Tooltip (Radix asChild) cần nhận event thật khi click */}
                <Tooltip content="Like" side="bottom">
                  <span className="inline-flex">
                    <Button
                      icon={faThumbsUp}
                      onClick={() => {
                        request
                          .put(`examples/${example?.slug}/like`, {
                            like: !isLike,
                          })
                          .then(({ data }) => {
                            setIsLike(data.like);
                            setExample((prev) =>
                              prev
                                ? { ...prev, count_like: data.count_like }
                                : prev,
                            );
                          })
                          .catch(() => {});
                      }}
                      {...(isLike && { iconColor: "#067eff" })}
                    />
                  </span>
                </Tooltip>
                <Tooltip content="Yêu thích" side="bottom">
                  <span className="inline-flex">
                    <Button
                      icon={faHeart}
                      onClick={() => {
                        request
                          .put(`examples/${example?.slug}/favorite`, {
                            favorited: !isHeart,
                          })
                          .then(({ data }) => {
                            setIsHeart(data.favorited);
                          })
                          .catch(() => {});
                      }}
                      {...(isHeart && { iconColor: "#f93a52" })}
                    />
                  </span>
                </Tooltip>
              </div>
            </div>
          </div>
        </div>
        <div className={cn(box, "flex max-h-[18.75rem] flex-col")}>
          <h1 className="mb-4 font-bold">Danh sách phần thi</h1>
          <div className="flex-1 overflow-y-auto rounded-2xl border border-solid border-disable pr-0.5">
            {partQuestions.map((part, index) => {
              const active = index === curentPart;
              return (
                <Button
                  key={index}
                  ref={(el) => {
                    if (el) partRefs.current[index] = el;
                  }}
                  onClick={() => {
                    dispatch(changePart(index));
                  }}
                  className={cn(
                    "group mx-0 my-2 h-[4.1875rem] w-full justify-start rounded-none hover:bg-disable [.app-btn+&]:ml-0",
                    "[&_svg]:rounded-full [&_svg]:bg-[rgb(233,30,99)] [&_svg]:px-[0.55rem] [&_svg]:py-2.5 [&_svg]:text-xl [&_svg]:text-white",
                    active && "bg-disable text-black",
                  )}
                  leftIcon={faBookOpen}
                >
                  <h1 className="mb-4 text-left text-sm font-normal group-hover:text-black">
                    {part.name}
                  </h1>
                  <p
                    className={cn(
                      "text-xs text-text group-hover:text-black",
                      active && "text-black",
                    )}
                  >
                    {part.questions.length} câu hỏi
                  </p>
                </Button>
              );
            })}
          </div>
          <div className="flex justify-center [&_p]:text-sm [&_p]:font-normal [&>div]:m-2 [&>div]:flex">
            <div>
              <p>Đúng : </p>
              <p className="mx-[0.3125rem] text-[green]">{result.correct}</p>
            </div>
            <div>
              <p>Sai : </p>
              <p className="mx-[0.3125rem] text-[red]">{result.wrong}</p>
            </div>
          </div>
        </div>
      </div>
      {/* Khu vực thi */}
      <div className="xsm:order-1">
        <CardContest className={box} />
      </div>
      {/* Khu vực chuyển câu hỏi (mobile: thanh dính đáy, dải số câu cuộn ngang) */}
      <div
        className={cn(
          box,
          "flex h-[28.125rem] max-w-[18.75rem] flex-col xsm:max-w-none",
          "xsm:sticky xsm:bottom-0 xsm:z-10 xsm:order-2 xsm:my-0 xsm:h-auto xsm:flex-row xsm:flex-wrap xsm:items-center xsm:rounded-b-none xsm:px-3 xsm:pt-2 xsm:pb-[calc(0.5rem+env(safe-area-inset-bottom))] xsm:shadow-[0_-0.25rem_1rem_rgba(0,0,0,0.08)]",
        )}
      >
        <div className="xsm:flex-1">
          <h3 className="font-bold">Mục lục</h3>
        </div>
        <div className="mt-2.5 mb-auto flex flex-wrap justify-center gap-3.5 overflow-y-auto pr-2 pl-4 xsm:order-last xsm:mt-2 xsm:mb-0 xsm:w-full xsm:flex-nowrap xsm:justify-start xsm:gap-2 xsm:overflow-x-auto xsm:overflow-y-hidden xsm:overscroll-x-contain xsm:p-0 xsm:pb-1">
          {partQuestions[curentPart]?.questions?.map((item, index) => {
            const isCorrect = item.correct === true;
            const isWrong = item.correct === false;
            const active = index === currentQuestion;

            return (
              <Button
                key={index}
                ref={(el) => {
                  if (el) buttonRefs.current[index] = el;
                }}
                onClick={() => dispatch(changeQuestion(index))}
                aria-label={`Câu ${index + 1}${isCorrect ? " (đúng)" : isWrong ? " (sai)" : ""}`}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "m-0 h-9 w-16 shrink-0 touch-manipulation justify-center bg-disable text-black xsm:h-10 xsm:w-12 [.app-btn+&]:ml-0",
                  isWrong && "bg-[red] text-white",
                  isCorrect && "bg-[green] text-white",
                  active && "bg-primary text-white",
                )}
              >
                {index + 1}
              </Button>
            );
          })}
        </div>
        <div className="mt-2.5 flex items-center justify-center xsm:mt-0">
          <Button
            onClick={retryExampleFalse}
            variant="primary"
            disable={!hasWrong}
            disabled={!hasWrong}
            title={hasWrong ? undefined : "Chưa có câu sai để làm lại"}
          >
            Làm lại câu sai
          </Button>
        </div>
      </div>
      {numQuestion > 0 && result.correct + result.wrong === numQuestion && (
        <PopupFinally
          partQuestions={partQuestions}
          score={score}
          canRetryWrong={hasWrong}
          exampleResult={{
            id: example?.id ?? 0,
            name: example?.name ?? "",
          }}
          getTime={() => timeRef.current?.getTime() ?? ""}
          onOpen={() => {
            timeRef.current?.stop();
          }}
          handleRetry={handleRetry}
          handleRetryExample={() => {
            // Bắt đầu lượt làm lại câu sai → tính giờ lại từ đầu.
            if (retryExampleFalse()) timeRef.current?.restart();
          }}
        />
      )}
    </div>
  );
}

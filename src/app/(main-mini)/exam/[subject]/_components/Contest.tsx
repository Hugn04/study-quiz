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
  "my-4 mr-4 ml-0 h-auto rounded-2xl bg-surface p-4 text-text shadow-[rgba(0,0,0,0.04)_0_0.625rem_0.625rem_0.25rem] xsm:mr-0 xsm:w-screen";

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
  const [example, setExample] = useState<Example>();
  const searchParams = useSearchParams();
  const { subject } = useParams<{ subject: string }>();
  const buttonRefs = useRef<(HTMLButtonElement | HTMLAnchorElement)[]>([]);
  const partRefs = useRef<(HTMLButtonElement | HTMLAnchorElement)[]>([]);
  const timeRef = useRef<TimeRef>(null);

  const [isLike, setIsLike] = useState(false);
  const [isHeart, setIsHeart] = useState(false);

  const retryExampleFalse = () => {
    dispatch(setPartQuestions(getExampleRetry(partQuestions)));
  };

  const fetchExample = () => request.get<ContestData>(`examples/${subject}`);

  const applyExample = (data: ContestData) => {
    const newExample = extractExample(data);
    setExample(newExample);
    dispatch(
      setPartQuestions(
        shuffleExample(
          [...data.question],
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

  const handleRetry = () => {
    handleGetExample();
    timeRef?.current?.restart();
  };

  const resultRef = useRef({
    example_slug: example?.slug,
    score:
      Math.round((10 / (example?.num_question ?? 0)) * result.correct * 10) /
      10,
  });

  useEffect(() => {
    resultRef.current = {
      example_slug: example?.slug,
      score:
        Math.round((10 / (example?.num_question ?? 0)) * result.correct * 10) /
        10,
    };
  }, [example?.slug, example?.num_question, result.correct]);

  // Gửi điểm khi rời trang (đóng tab / F5) hoặc khi unmount (điều hướng trong app).
  useEffect(() => {
    let shouldSendApi = false;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
      shouldSendApi = true;
    };

    const handleUnload = () => {
      if (shouldSendApi) {
        navigator.sendBeacon(
          `${ENV.API_URL}examples/${resultRef.current.example_slug}/scores`,
          JSON.stringify(resultRef.current),
        );
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("unload", handleUnload);

    return () => {
      shouldSendApi = true;
      handleUnload();
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("unload", handleUnload);
    };
  }, []);

  useEffect(() => {
    buttonRefs.current[currentQuestion]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "center",
    });
  }, [currentQuestion]);

  useEffect(() => {
    partRefs.current[curentPart]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "center",
    });
  }, [curentPart]);

  if (isLoading) {
    return <div></div>;
  }

  return (
    <div className="flex w-full justify-around pl-4 xsm:flex-col xsm:p-0">
      {/* Thông tin đề */}
      <div>
        <div className={cn(box, "h-[18.25rem] w-[17.875rem]")}>
          <h1 className="font-bold">{example?.name}</h1>
          <div className="mt-2.5 flex items-center">
            <Avatar
              url={example?.user.avatar ?? ""}
              size={34}
              frameUrl={example?.user.role === "admin" ? IMAGES.frame : ""}
            />
            <p className="mx-2.5">{example?.user.name}</p>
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
      <div>
        <CardContest className={box} />
      </div>
      {/* Khu vực chuyển câu hỏi */}
      <div
        className={cn(
          box,
          "flex h-[28.125rem] max-w-[18.75rem] flex-col xsm:max-w-none",
        )}
      >
        <div>
          <h3 className="font-bold">Mục lục</h3>
        </div>
        <div className="mt-2.5 mb-auto flex flex-wrap justify-center gap-3.5 overflow-y-auto pr-2 pl-4 xsm:p-0">
          {partQuestions[curentPart]?.questions?.map((item, index) => {
            let isCorrect = false;
            if (item.choose !== undefined) {
              isCorrect = item.answers[item.choose].is_correct;
            }
            const isWrong = !isCorrect && item.choose !== undefined;
            const active = index === currentQuestion;

            return (
              <Button
                key={index}
                ref={(el) => {
                  if (el) buttonRefs.current[index] = el;
                }}
                onClick={() => dispatch(changeQuestion(index))}
                className={cn(
                  "m-0 h-9 w-16 justify-center bg-disable text-black [.app-btn+&]:ml-0",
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
        <div className="mt-2.5 flex items-center justify-center">
          <Button onClick={retryExampleFalse} variant="primary">
            Làm lại câu sai
          </Button>
        </div>
      </div>
      {result.correct + result.wrong === numQuestion && (
        <PopupFinally
          partQuestions={partQuestions}
          exampleResult={{
            id: example?.id ?? 0,
            name: example?.name ?? "",
          }}
          getTime={() => timeRef.current?.getTime() ?? ""}
          onOpen={() => {
            timeRef.current?.stop();
          }}
          handleRetry={handleRetry}
          handleRetryExample={retryExampleFalse}
        />
      )}
    </div>
  );
}

"use client";

import {
  faCircleQuestion,
  faThumbsUp,
} from "@fortawesome/free-regular-svg-icons";
import { faSquarePollVertical } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Avatar from "@/components/Avatar";
import { Tooltip } from "@/components/ui/tooltip";
import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { cn } from "@/lib/utils";
import type {
  Contest,
  Example,
  MyScore,
  PartQuestion,
  Score,
} from "@/types/exam";
import convertExampleToText from "@/utils/convertExampleToText";
import extractExample from "@/utils/extractExample";

import ItemRank from "./ItemRank";
import PopupStart from "./PopupStart";

const box =
  "my-4 mr-4 ml-0 h-auto rounded-2xl bg-surface p-4 text-text shadow-[rgba(0,0,0,0.04)_0_0.625rem_0.625rem_0.25rem] xsm:mr-0 xsm:w-screen";

export type PreviewInitialData = {
  scores: Score[];
  myScore: MyScore | null;
  contest: Contest;
} | null;

export default function PreviewExample({
  initialData = null,
}: {
  /** Dữ liệu đã fetch ở server (SSR). `null` → client tự fetch. */
  initialData?: PreviewInitialData;
}) {
  const { subject } = useParams<{ subject: string }>();

  const [score, setScores] = useState<Score[]>(initialData?.scores ?? []);
  const [myScore, setMyScores] = useState<MyScore | null>(
    initialData?.myScore ?? null,
  );
  const [example, setExample] = useState<Example | undefined>(
    initialData ? extractExample(initialData.contest) : undefined,
  );
  const [partQuestions, setPartQuestions] = useState<PartQuestion[]>(
    initialData ? [...initialData.contest.question] : [],
  );
  // Đề đã có dữ liệu (từ server) → không fetch lại lần đầu.
  const loadedSubject = useRef<string | null>(initialData ? subject : null);

  useEffect(() => {
    if (loadedSubject.current === subject) return;
    loadedSubject.current = subject;
    const fetchData = async () => {
      try {
        const [scoreRes, questionRes] = await Promise.all([
          request.get(`examples/${subject}/scores`),
          request.get<Contest>(`examples/${subject}`),
        ]);
        setScores(scoreRes.data.scores);
        setMyScores(scoreRes.data.user_score);
        setExample(extractExample(questionRes.data));
        setPartQuestions([...questionRes.data.question]);
      } catch (err) {
        console.error(err);
        setPartQuestions([]);
      }
    };

    fetchData();
  }, [subject]);

  return (
    <div className="flex w-full justify-center pl-4 xsm:flex-col xsm:p-0">
      <div className="flex-5">
        <div className={cn(box, "flex xsm:flex-col")}>
          <Image
            src={example?.image || IMAGES.defaultCard}
            alt=""
            width={616}
            height={348}
            unoptimized={!!example?.image}
            className="mr-4 h-[10.875rem] w-[19.25rem] object-cover xsm:m-0"
          />
          <div>
            <div className="mb-4">{example?.name}</div>
            <div className="mb-4 flex px-4 [&_*]:text-lg [&_p]:ml-2 [&>div]:mr-2.5 [&>div]:flex">
              <div>
                <Tooltip content="Số câu hỏi" side="bottom">
                  <span className="inline-flex items-center">
                    <FontAwesomeIcon color="#fca218" icon={faCircleQuestion} />
                  </span>
                </Tooltip>
                <p>{example?.num_question}</p>
              </div>
              <div>
                <Tooltip content="Số lượt thi" side="bottom">
                  <span className="inline-flex items-center">
                    <FontAwesomeIcon
                      color="#2cb44c"
                      icon={faSquarePollVertical}
                    />
                  </span>
                </Tooltip>
                <p>{example?.count_test}</p>
              </div>
              <div>
                <Tooltip content="Like" side="bottom">
                  <span className="inline-flex items-center">
                    <FontAwesomeIcon
                      color="rgb(10, 143, 220)"
                      icon={faThumbsUp}
                    />
                  </span>
                </Tooltip>
                <p>{example?.count_like}</p>
              </div>
            </div>
            <div className="flex">
              <PopupStart slug={subject}>Bắt đầu</PopupStart>
            </div>
          </div>
        </div>
        <div className={box}>
          <div
            dangerouslySetInnerHTML={{
              __html: convertExampleToText(partQuestions, "<br>", 2),
            }}
          ></div>
        </div>
      </div>
      <div
        className={cn(
          box,
          "flex h-full flex-3 flex-col bg-[#1086ff] text-white",
        )}
      >
        <div>Bảng xếp hạng</div>
        <hr />
        <div>
          <div className="flex w-full items-center justify-center bg-[#1086ff] py-2">
            <div className="flex flex-col items-center">
              <Avatar
                url={myScore ? myScore.user.avatar : ""}
                size={80}
                frameUrl={myScore?.user.role === "admin" ? IMAGES.frame : ""}
              />
              {myScore?.ranking ? `No.${myScore.ranking}` : "Không có xếp hạng"}
            </div>
          </div>
          <div className="max-h-[25rem] overflow-y-auto">
            {score.length > 0 &&
              score.map((item, index) => (
                <ItemRank
                  key={index}
                  point={item.score}
                  userInfo={item.user}
                  rank={index + 1}
                >
                  <Link href={ROUTES.profile(item.user.slug)}>
                    {item.user.name}
                  </Link>
                </ItemRank>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

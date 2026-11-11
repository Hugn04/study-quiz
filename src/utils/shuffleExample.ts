import type { PartQuestion } from "@/types/exam";

import { prepareForContest } from "./questionTypes";

/** Xáo đề trước khi làm bài (xem `prepareForContest`). */
const shuffleExample = (
  exam: PartQuestion[],
  isQuestionShuffle: boolean,
  isAnswerShuffle: boolean,
): PartQuestion[] =>
  prepareForContest(exam, {
    shuffleQuestions: isQuestionShuffle,
    shuffleAnswers: isAnswerShuffle,
  });

export default shuffleExample;

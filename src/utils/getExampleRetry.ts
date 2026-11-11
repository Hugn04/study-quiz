import type { PartQuestion } from "@/types/exam";

import { getRetryParts } from "./questionTypes";

/** Đề "Làm lại câu sai": giữ câu sai + chưa làm (xem `getRetryParts`). */
const getExampleRetry = (partQuestions: PartQuestion[]) =>
  getRetryParts(partQuestions);

export default getExampleRetry;

// redux/contestSlice.ts
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { PartQuestion, Question, QuestionResponse } from "@/types/exam";
import {
  gradeQuestion,
  questionPoints,
  totalPoints,
} from "@/utils/questionTypes";

interface ContestState {
  partQuestions: PartQuestion[];
  currentPart: number;
  currentQuestion: number;
  numQuestion: number;
  /** Tổng điểm của đề đang làm (theo `points` từng câu). */
  totalPoints: number;
  timeSkipQuestion: number;
  /** correct / wrong: số câu; earned: điểm đạt được (cộng `points` câu đúng). */
  result: { correct: number; wrong: number; earned: number };
}

const initState: ContestState = {
  partQuestions: [],
  currentPart: 0,
  numQuestion: 0,
  totalPoints: 0,
  currentQuestion: 0,
  timeSkipQuestion: 1,
  result: { correct: 0, wrong: 0, earned: 0 },
};

/** Điểm bài thang 10 (làm tròn 1 chữ số). */
export const scoreOf = (state: Pick<ContestState, "result" | "totalPoints">) =>
  state.totalPoints > 0
    ? Math.round((10 * state.result.earned * 10) / state.totalPoints) / 10
    : 0;

const contestSlice = createSlice({
  name: "contest",
  initialState: initState,
  reducers: {
    setPartQuestions: (state, action: PayloadAction<PartQuestion[]>) => {
      state.partQuestions = action.payload;
      const num = action.payload.reduce((total, item) => {
        return total + item.questions.length;
      }, 0);
      state.numQuestion = num;
      state.totalPoints = totalPoints(action.payload);
      state.currentPart = 0;
      state.currentQuestion = 0;
      state.result = { correct: 0, wrong: 0, earned: 0 };
    },
    setEditPartQuestions: (state, action: PayloadAction<PartQuestion[]>) => {
      const objExample = action.payload;
      if (!objExample[state.currentPart]) {
        state.currentPart = objExample.length - 1;
        // setCurentPart(objExample.length - 1);
      } else {
        const curentPartExample = objExample[state.currentPart].questions;
        if (!curentPartExample[state.currentQuestion]) {
          state.currentQuestion = curentPartExample.length - 1;
          // setCurentQuestion(curentPartExample.length - 1);
        }
      }
      state.partQuestions = action.payload;
      const num = action.payload.reduce((total, item) => {
        return total + item.questions.length;
      }, 0);
      state.numQuestion = num;
    },
    /**
     * Nộp câu trả lời cho câu hiện tại (mọi dạng, xem `QuestionResponse`).
     * Mỗi câu chỉ nộp 1 lần; chấm ngay bằng `gradeQuestion`.
     */
    answerQuestion: (state, action: PayloadAction<QuestionResponse>) => {
      const question =
        state.partQuestions[state.currentPart]?.questions[
          state.currentQuestion
        ];
      if (!question || question.correct !== undefined) return;
      question.response = action.payload;
      question.correct = gradeQuestion(question, action.payload);
      if (question.correct) {
        state.result.correct += 1;
        state.result.earned += questionPoints(question);
      } else {
        state.result.wrong += 1;
      }
    },
    /**
     * Chuyển câu: "next" / "prev" đi xuyên phần (bỏ qua phần rỗng, dừng ở đầu / cuối đề);
     * số = câu trong phần hiện tại.
     */
    changeQuestion: (
      state,
      action: PayloadAction<number | "next" | "prev">,
    ) => {
      const type = action.payload;
      const parts = state.partQuestions;
      const current = parts[state.currentPart];
      if (!current) return;
      if (typeof type === "number") {
        if (type >= 0 && type < current.questions.length) {
          state.currentQuestion = type;
        }
        return;
      }
      if (type === "next") {
        if (state.currentQuestion < current.questions.length - 1) {
          state.currentQuestion += 1;
          return;
        }
        for (let p = state.currentPart + 1; p < parts.length; p++) {
          if (parts[p].questions.length > 0) {
            state.currentPart = p;
            state.currentQuestion = 0;
            return;
          }
        }
        return;
      }
      if (state.currentQuestion > 0) {
        state.currentQuestion -= 1;
        return;
      }
      for (let p = state.currentPart - 1; p >= 0; p--) {
        if (parts[p].questions.length > 0) {
          state.currentPart = p;
          state.currentQuestion = parts[p].questions.length - 1;
          return;
        }
      }
    },
    /** Nhảy tới câu bất kỳ (mục lục gộp mọi phần). */
    goToQuestion: (
      state,
      action: PayloadAction<{ part: number; question: number }>,
    ) => {
      const { part, question } = action.payload;
      if (!state.partQuestions[part]?.questions[question]) return;
      state.currentPart = part;
      state.currentQuestion = question;
    },
    changePart: (state, action: PayloadAction<number>) => {
      state.currentPart = action.payload;
      state.currentQuestion = 0;
    },
    setCurrentQuestion: (state, action: PayloadAction<Question>) => {
      state.partQuestions[state.currentPart].questions[state.currentQuestion] =
        action.payload;
    },
    addQuestion: (state, action: PayloadAction<Question>) => {
      state.partQuestions[state.currentPart].questions.push(action.payload);
      state.currentQuestion =
        state.partQuestions[state.currentPart].questions.length - 1;
    },
    deleteCurrentQuestion: (state) => {
      if (state.partQuestions[state.currentPart].questions.length <= 1) return;
      state.partQuestions[state.currentPart].questions.splice(
        state.currentQuestion,
        1,
      );
      if (state.currentQuestion !== 0) state.currentQuestion -= 1;
    },
    setTimeSkipQuestion: (state, action: PayloadAction<number>) => {
      state.timeSkipQuestion = action.payload;
    },
  },
});

export const {
  setPartQuestions,
  answerQuestion,
  changeQuestion,
  goToQuestion,
  changePart,
  setEditPartQuestions,
  setCurrentQuestion,
  addQuestion,
  deleteCurrentQuestion,
  setTimeSkipQuestion,
} = contestSlice.actions;
export default contestSlice.reducer;

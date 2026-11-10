import {
  combineReducers,
  configureStore,
  type UnknownAction,
} from "@reduxjs/toolkit";

import contestReducer from "./slices/contestSlice";

const combinedReducer = combineReducers({
  contest: contestReducer,
});

type CombinedState = ReturnType<typeof combinedReducer>;

/** Root reducer hỗ trợ reset toàn bộ state khi đăng xuất. */
const rootReducer = (
  state: CombinedState | undefined,
  action: UnknownAction,
) => {
  if (action.type === "RESET_STORE") {
    state = undefined;
  }
  return combinedReducer(state, action);
};

/** Tạo store mới cho mỗi request/cây React (pattern Redux + Next App Router). */
export const makeStore = () => configureStore({ reducer: rootReducer });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

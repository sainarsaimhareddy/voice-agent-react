import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { api } from "./api";
import type { Selection } from "./contracts";

const empty = (): Selection => ({ mode: "ids", ids: [] });

const selection = createSlice({
  name: "selection",
  initialState: empty,
  reducers: {
    clear: empty,
    allMatches: (_, action: PayloadAction<Extract<Selection, { mode: "matches" }>>) => action.payload,
    setChecked: (state, { payload }: PayloadAction<{ ids: string[]; checked: boolean }>) => {
      // Page changes update a set of IDs. In a frozen filter we instead edit exclusions.
      const include = state.mode === "ids" ? payload.checked : !payload.checked;
      const next = new Set(state.mode === "ids" ? state.ids : state.excluded);
      for (const id of payload.ids) {
        if (include) next.add(id);
        else next.delete(id);
      }
      if (state.mode === "ids") state.ids = [...next];
      else state.excluded = [...next];
    },
  },
});

export function makeStore() {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer, selection: selection.reducer },
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
}

export const { clear, allMatches, setChecked } = selection.actions;
type Store = ReturnType<typeof makeStore>;
export const useAppDispatch = useDispatch.withTypes<Store["dispatch"]>();
export const useAppSelector = useSelector.withTypes<ReturnType<Store["getState"]>>();

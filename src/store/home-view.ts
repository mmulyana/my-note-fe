import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export type BoardView = "grid" | "masonry";
export type HomeView = BoardView | "split";

export const homeViewAtom = atomWithStorage<HomeView>("home-view", "grid");

export const boardViewAtom = atom<BoardView>((get) => {
  const view = get(homeViewAtom);
  return view === "split" ? "grid" : view;
});

export type NoteFilter = "all" | "tasks" | "foldered" | "loose";

export const noteFilterAtom = atom<NoteFilter>("all");

export const homeArrangeAtom = atom(false);


export const selectedNoteIdsAtom = atom<string[]>([]);

export const selectModeAtom = atom((get) => get(selectedNoteIdsAtom).length > 0);

export const NOTE_DRAG_TYPE = "application/x-note-ids";

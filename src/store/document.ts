import type { DocItem } from "@/lib/types";
import { atom } from "jotai";

export const noteViewAtom = atom<"note" | "children">("note");

export const editingIdAtom = atom<string | null>(null);

export const editingDocAtom = atom<DocItem | null>(null);

export const hasChangedAtom = atom(false);

export const isNewNoteAtom = atom(false);

export const noteModalOpenAtom = atom(false);

export const noteSurfaceAtom = atom<"modal" | "pane">("modal");

export const leaveNoteAtom = atom<{ run: () => Promise<void> } | null>(null);

export const noteSwitchingAtom = atom<string | null>(null);

export const editingFolderIdAtom = atom<string | null>(null);

export const resetEditingAtom = atom(null, (_get, set) => {
  set(editingIdAtom, null);
  set(editingDocAtom, null);
  set(hasChangedAtom, false);
  set(isNewNoteAtom, false);
  set(editingFolderIdAtom, null);
  set(noteModalOpenAtom, false);
  set(noteSwitchingAtom, null);
  set(noteViewAtom, "note");
});

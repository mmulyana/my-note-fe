import type { DocItem } from "@/lib/types";
import { atom } from "jotai";

export const noteViewAtom = atom<"note" | "children">("note");

export const editingIdAtom = atom<string | null>(null);

export const editingDocAtom = atom<DocItem | null>(null);

export const hasChangedAtom = atom(false);

export const isNewNoteAtom = atom(false);

export const noteModalOpenAtom = atom(false);

export const noteSwitchingAtom = atom<string | null>(null);

export const editingFolderIdAtom = atom<string | null>(null);

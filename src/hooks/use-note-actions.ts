import { useCallback } from "react";
import { useStore } from "jotai";
import { useQueryClient } from "@tanstack/react-query";
import { request } from "@/lib/api-client";
import { urls } from "@/lib/urls";
import type { NoteFlags } from "@/lib/types";
import {
  editingDocAtom,
  editingFolderIdAtom,
  editingIdAtom,
  resetEditingAtom,
} from "@/store/document";

export function useNoteActions() {
  const queryClient = useQueryClient();
  const store = useStore();

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
    [queryClient],
  );

  const setFlags = useCallback(
    async (id: string, flags: NoteFlags) => {
      store.set(editingDocAtom, (prev) => (prev?.id === id ? { ...prev, ...flags } : prev));
      try {
        await request(urls.NoteFlags(id), { method: "PATCH", body: flags });
      } catch (err) {
        console.error("Failed to update note:", err);
      }
      await refresh();
    },
    [refresh, store],
  );

  const setParent = useCallback(
    async (id: string, parentId: string | null) => {
      try {
        await request(urls.NoteParent(id), {
          method: "PATCH",
          body: { parentId },
        });
      } finally {
        await refresh();
      }
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      if (store.get(editingIdAtom) === id) store.set(resetEditingAtom);
      try {
        await request(urls.Note(id), { method: "DELETE" });
      } catch (err) {
        console.error("Failed to delete note:", err);
      }
      await refresh();
    },
    [refresh, store],
  );

  const moveToFolder = useCallback(
    async (ids: string[], folderId: string | null) => {
      const editingId = store.get(editingIdAtom);
      // note: autosave selalu mengirim folderId, jadi nilai lama akan mengembalikan note ke folder sebelumnya
      if (editingId && ids.includes(editingId)) store.set(editingFolderIdAtom, folderId);
      try {
        await request(urls.NotesFolder, { method: "PATCH", body: { ids, folderId } });
      } catch (err) {
        console.error("Failed to move notes:", err);
      }
      await Promise.all([
        refresh(),
        queryClient.invalidateQueries({ queryKey: ["folders"] }),
        queryClient.invalidateQueries({ queryKey: ["notes", "counts"] }),
      ]);
    },
    [refresh, queryClient, store],
  );

  return { setFlags, setParent, remove, moveToFolder };
}

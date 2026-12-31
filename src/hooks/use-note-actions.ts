import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { request } from "@/lib/api-client";
import { cacheDeletedNote, cacheNoteFlags } from "@/lib/note-cache";
import { urls } from "@/lib/urls";
import type { NoteFlags } from "@/lib/types";

export function useNoteActions() {
  const queryClient = useQueryClient();

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
    [queryClient],
  );

  const setFlags = useCallback(
    async (id: string, flags: NoteFlags) => {
      try {
        await request(urls.NoteFlags(id), { method: "PATCH", body: flags });
        cacheNoteFlags(queryClient, id, flags);
      } catch (err) {
        console.error("Failed to update note:", err);
        await refresh();
      }
    },
    [refresh, queryClient],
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
      try {
        await request(urls.Note(id), { method: "DELETE" });
        cacheDeletedNote(queryClient, id);
      } catch (err) {
        console.error("Failed to delete note:", err);
        await refresh();
      }
    },
    [refresh, queryClient],
  );

  const moveToFolder = useCallback(
    async (ids: string[], folderId: string | null) => {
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
    [refresh, queryClient],
  );

  return { setFlags, setParent, remove, moveToFolder };
}

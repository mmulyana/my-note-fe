import { useCallback, useRef } from "react";
import { useStore } from "jotai";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import {
  editingIdAtom,
  editingDocAtom,
  hasChangedAtom,
  isNewNoteAtom,
  editingFolderIdAtom,
  leaveNoteAtom,
  noteModalOpenAtom,
  noteSurfaceAtom,
  noteSwitchingAtom,
  noteViewAtom,
  resetEditingAtom,
} from "@/store/document";
import type { CoverStyle, DocItem, DocumentPayload, NoteCoverImage, NoteDetail, NoteFlags } from "@/lib/types";
import { assembleDoc } from "@/lib/blocks";
import { newId, deriveListFields, toDocItem } from "@/lib/utils";
import { ApiError, request } from "@/lib/api-client";
import type { JSONContent } from "@tiptap/react";
import type { IApi } from "@/lib/types";
import { morphNoteClose, morphNoteOpen } from "@/lib/note-morph";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { urls } from "@/lib/urls";

interface CreateNoteResponse {
  id: string;
  title: string;
  content: string;
  todos: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface FinalContent {
  html: string;
  json?: JSONContent;
  // note: isi sebenarnya belum diketahui (editor belum jadi, atau block belum selesai dimuat), jadi jangan dianggap kosong
  incomplete?: boolean;
}

function notifyConflict(err: unknown) {
  if (err instanceof ApiError && err.status === 409) {
    window.alert("This note was updated in a newer version. Please refresh the page.");
  }
}

function isEmptyHtml(html: string): boolean {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const hasText = (parsed.body.textContent ?? "").trim().length > 0;
  const hasTask = parsed.querySelector('[data-type="taskItem"]') != null;
  const hasLink = parsed.querySelector('[data-type="link-card"]') != null;
  const hasImage = parsed.querySelector("img") != null;
  return !hasText && !hasTask && !hasLink && !hasImage;
}

export function useDocumentActions() {
  const store = useStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isMobile = useIsMobile();

  const resetEditing = useCallback(() => store.set(resetEditingAtom), [store]);

  // note: di panel, note lain bisa dibuka saat note sebelumnya masih terbuka; perubahan yang belum tersimpan harus dikirim dulu sebelum editingId berganti
  const leavePane = useCallback(async () => {
    const leave = store.get(leaveNoteAtom);
    if (store.get(noteSurfaceAtom) !== "pane" || !leave) return;
    if (!store.get(noteSwitchingAtom)) store.set(noteSwitchingAtom, "new");
    await leave.run();
  }, [store]);

  const openNewWith = useCallback(
    async (content: string) => {
      if (store.get(editingIdAtom)) {
        store.set(noteSwitchingAtom, null);
        await leavePane();
        store.set(noteSwitchingAtom, null);
      }
      const id = newId();
      const { preview, todoSummary } = deriveListFields(content);
      const folderId = pathname.match(/^\/folder\/([^/]+)/)?.[1] ?? null;
      store.set(hasChangedAtom, false);
      store.set(isNewNoteAtom, true);
      store.set(editingFolderIdAtom, folderId);
      store.set(editingDocAtom, {
        id,
        content,
        preview,
        todoSummary,
        updatedAt: Date.now(),
        labels: [],
        folderId,
      });
      store.set(editingIdAtom, id);
      store.set(noteModalOpenAtom, true);
      if (isMobile) navigate(`/note/${id}`);
    },
    [store, isMobile, navigate, pathname, leavePane],
  );

  const openNew = useCallback(() => openNewWith(""), [openNewWith]);

  const openNewChild = useCallback(
    (parent: Pick<DocItem, "id" | "title" | "folderId" | "folder" | "secret" | "archived">) => {
      const id = newId();
      const folderId = parent.folderId ?? null;
      store.set(hasChangedAtom, false);
      store.set(isNewNoteAtom, true);
      store.set(editingFolderIdAtom, folderId);
      store.set(editingDocAtom, {
        id,
        content: "",
        preview: "",
        todoSummary: { total: 0, done: 0 },
        updatedAt: Date.now(),
        labels: [],
        folderId,
        folder: parent.folder,
        secret: parent.secret,
        archived: parent.archived,
        parentId: parent.id,
        parent: { id: parent.id, title: parent.title ?? "" },
      });
      store.set(editingIdAtom, id);
      store.set(noteViewAtom, "note");
      store.set(noteModalOpenAtom, true);
      if (isMobile || pathname.startsWith("/note/")) navigate(`/note/${id}`);
    },
    [store, isMobile, navigate, pathname],
  );

  const fetchNoteDoc = useCallback(async (id: string): Promise<DocItem | null> => {
    try {
      const detail = await request<IApi<NoteDetail>>(urls.NoteWithBlocks(id));
      const rows = detail.data.blocks ?? [];
      return {
        id: detail.data.id,
        parentId: detail.data.parentId ?? null,
        parent: detail.data.parent ?? null,
        title: detail.data.title,
        children: (detail.data.children ?? []).map(toDocItem),
        content: detail.data.content,
        contentJson: assembleDoc(rows) ?? detail.data.contentJson ?? null,
        contentVersion: detail.data.contentVersion,
        blockIds: rows.map((b) => b.id),
        blocksCursor:
          detail.data.hasMore && rows.length > 0
            ? rows[rows.length - 1].position
            : null,
        preview: "",
        todoSummary: { total: 0, done: 0 },
        labels: (detail.data.labels ?? []).map(({ id, name }) => ({
          id,
          name,
        })),
        folderId: detail.data.folderId ?? null,
        updatedAt: new Date(detail.data.updatedAt).getTime(),
        folder: detail.data.folder,
        secret: detail.data.secret,
        archived: detail.data.archived,
        pinned: detail.data.pinned,
        cover: detail.data.cover,
        coverStyle: detail.data.coverStyle,
      };
    } catch (err) {
      console.error("Failed to fetch note detail:", err);
      return null;
    }
  }, []);

  const showNoteDoc = useCallback(
    (doc: DocItem) => {
      store.set(hasChangedAtom, false);
      store.set(isNewNoteAtom, false);
      store.set(editingFolderIdAtom, doc.folderId ?? null);
      store.set(editingDocAtom, doc);
      store.set(editingIdAtom, doc.id);
      store.set(noteViewAtom, "note");
      store.set(noteModalOpenAtom, true);
    },
    [store],
  );

  const openNewFromTemplate = useCallback(
    async (templateId: string) => {
      const id = newId();
      const folderId = pathname.match(/^\/folder\/([^/]+)/)?.[1] ?? null;
      try {
        await request(urls.TemplateNotes(templateId), {
          method: "POST",
          body: { id, folderId },
        });
      } catch (err) {
        console.error("Failed to create note from template:", err);
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["labels"] });
      if (isMobile) {
        navigate(`/note/${id}`);
        return;
      }
      const doc = await fetchNoteDoc(id);
      if (!doc) return;
      store.set(noteSwitchingAtom, null);
      await leavePane();
      store.set(noteSwitchingAtom, null);
      showNoteDoc(doc);
    },
    [store, pathname, queryClient, isMobile, navigate, fetchNoteDoc, showNoteDoc, leavePane],
  );

  const openNoteData = useCallback(
    async (id: string) => {
      if (store.get(noteSurfaceAtom) === "pane") {
        if (store.get(editingIdAtom) === id) {
          store.set(noteSwitchingAtom, null);
          return;
        }
        store.set(noteSwitchingAtom, id);
        const doc = await fetchNoteDoc(id);
        if (store.get(noteSwitchingAtom) !== id) return;
        if (doc) {
          await leavePane();
          if (store.get(noteSwitchingAtom) !== id) return;
          showNoteDoc(doc);
        }
        store.set(noteSwitchingAtom, null);
        return;
      }
      const doc = await fetchNoteDoc(id);
      if (doc) morphNoteOpen(id, () => showNoteDoc(doc));
    },
    [store, fetchNoteDoc, showNoteDoc, leavePane],
  );

  const openNote = useCallback(
    (id: string) => {
      if (isMobile) {
        navigate(`/note/${id}`);
        return;
      }
      openNoteData(id);
    },
    [isMobile, navigate, openNoteData],
  );

  const persist = useCallback(
    async (
      payload: DocumentPayload,
      opts: {
        overrideFolderId?: string | null;
        flags?: NoteFlags;
      } = {},
    ) => {
      const editingId = store.get(editingIdAtom);
      if (!editingId) return;

      const isNewNote = store.get(isNewNoteAtom);
      const hasChanged = store.get(hasChangedAtom);
      const { overrideFolderId, flags } = opts;
      const isMetadataOnlyChange = overrideFolderId !== undefined;
      if (isNewNote && !hasChanged && isMetadataOnlyChange) return;
      store.set(hasChangedAtom, true);

      if (flags) {
        store.set(editingDocAtom, (prev) => (prev ? { ...prev, ...flags } : prev));
      }

      const fId =
        overrideFolderId !== undefined
          ? overrideFolderId
          : store.get(editingFolderIdAtom);
      const diff = payload.todoDiff;
      const todoDiff = diff
        ? {
            added: diff.added.map((t) => ({
              id: t.id,
              checked: t.checked,
              text: t.text,
              deadline: t.deadline,
              today: t.today,
              priority: t.priority,
              tags: t.tags,
            })),
            updated: diff.updated.map((u) => ({
              id: u.id,
              fields: Object.fromEntries(
                u.changedFields.map((f) => [f, u.after[f]]),
              ),
            })),
            removed: diff.removed.map((t) => t.id),
          }
        : undefined;

      const ld = payload.linkDiff;
      const linkDiff = ld
        ? {
            added: ld.added,
            updated: ld.updated.map((u) => ({
              id: u.id,
              fields: Object.fromEntries(
                u.changedFields.map((f) => [f, u.after[f]]),
              ),
            })),
            removed: ld.removed.map((l) => l.id),
          }
        : undefined;

      const ad = payload.attachmentDiff;
      const attachmentDiff = ad
        ? { added: ad.added, removed: ad.removed.map((a) => a.id) }
        : undefined;

      const body = {
        blockDiff: payload.blockDiff,
        preview: payload.preview,
        todoDiff,
        linkDiff,
        attachmentDiff,
        labels: payload.labels,
        folderId: fId,
        ...flags,
      };

      try {
        if (isNewNote) {
          await request<IApi<CreateNoteResponse>>(urls.Notes, {
            method: "POST",
            // note: isi note masuk lewat blockDiff di PATCH berikutnya; kalau contentJson ikut dikirim, note langsung v2 dan blockDiff ditolak
            body: {
              id: editingId,
              parentId: store.get(editingDocAtom)?.parentId ?? undefined,
            },
          });
          store.set(isNewNoteAtom, false);
        }
        await request(urls.Note(editingId), { method: "PATCH", body });
        queryClient.invalidateQueries({ queryKey: ["notes"] });
        queryClient.invalidateQueries({ queryKey: ["labels"] });
      } catch (err) {
        console.error("Save failed:", err);
        notifyConflict(err);
      }
    },
    [store, queryClient],
  );

  const autoSave = useCallback(
    (payload: DocumentPayload, overrideFolderId?: string | null) =>
      persist(payload, { overrideFolderId }),
    [persist],
  );

  const closingRef = useRef(false);
  const closeEditor = useCallback(
    async (final: FinalContent, { reset = true }: { reset?: boolean } = {}) => {
      const id = store.get(editingIdAtom);
      const changed = store.get(hasChangedAtom);
      const wasNew = store.get(isNewNoteAtom);
      const hasChildren = (store.get(editingDocAtom)?.children?.length ?? 0) > 0;
      const hasCover = Boolean(store.get(editingDocAtom)?.cover);
      if (reset) {
        // note: penutupan jatuh setelah snapshot, jadi klik atau Escape kedua di sela itu harus diabaikan
        if (closingRef.current) return;
        closingRef.current = true;
        try {
          await morphNoteClose(id, resetEditing);
        } finally {
          closingRef.current = false;
        }
      }

      if (!id) return;

      if (wasNew && !changed) {
        return;
      }

      if (!final.incomplete && isEmptyHtml(final.html) && !hasChildren && !hasCover) {
        if (!wasNew) {
          try {
            await request(urls.Note(id), { method: "DELETE" });
          } catch (err) {
            console.error("Failed to delete empty note:", err);
          }
        }
        queryClient.invalidateQueries({ queryKey: ["notes"] });
      } else if (changed) {
        queryClient.invalidateQueries({ queryKey: ["notes"] });
      }
    },
    [store, resetEditing, queryClient],
  );

  const openRelated = useCallback(
    async (id: string, final: FinalContent) => {
      if (isMobile || pathname.startsWith("/note/")) {
        await closeEditor(final);
        navigate(`/note/${id}`);
        return;
      }
      store.set(noteSwitchingAtom, id);
      const next = await fetchNoteDoc(id);
      if (next) {
        await closeEditor(final, { reset: false });
        showNoteDoc(next);
      }
      store.set(noteSwitchingAtom, null);
    },
    [isMobile, pathname, navigate, store, fetchNoteDoc, closeEditor, showNoteDoc],
  );

  const archiveDoc = useCallback(
    (payload: DocumentPayload, archived = true) =>
      persist(payload, { flags: { archived } }),
    [persist],
  );
  const pinnedDoc = useCallback(
    (payload: DocumentPayload, pinned = true) =>
      persist(payload, { flags: { pinned } }),
    [persist],
  );
  const secretDoc = useCallback(
    (payload: DocumentPayload, secret = true) =>
      persist(payload, { flags: { secret } }),
    [persist],
  );

  const coverStyleDoc = useCallback(
    (payload: DocumentPayload, coverStyle: CoverStyle) =>
      persist(payload, { flags: { coverStyle } }),
    [persist],
  );

  const coverDoc = useCallback(
    (payload: DocumentPayload, cover: NoteCoverImage | null) =>
      persist(payload, { flags: { cover } }),
    [persist],
  );

  const deleteDoc = useCallback(async () => {
    const id = store.get(editingIdAtom);
    const wasNew = store.get(isNewNoteAtom);
    resetEditing();
    if (isMobile) navigate(-1);
    if (id && !wasNew) {
      try {
        await request(urls.Note(id), { method: "DELETE" });
        queryClient.invalidateQueries({ queryKey: ["notes"] });
      } catch (err) {
        console.error("Failed to delete note:", err);
      }
    }
  }, [store, resetEditing, queryClient, isMobile, navigate]);

  return {
    openNew,
    openNewWith,
    openNewFromTemplate,
    openNewChild,
    openRelated,
    openNote,
    openNoteData,
    autoSave,
    closeEditor,
    deleteDoc,
    archiveDoc,
    pinnedDoc,
    secretDoc,
    coverStyleDoc,
    coverDoc,
  };
}

import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type {
  AttachmentPayload,
  DocumentPayload,
  LinkPayload,
  TodoPayload,
} from "@/lib/types";
import {
  diffBlocks,
  extractBlocks,
  snapshotOf,
  type BlockSnapshot,
} from "@/lib/blocks";
import {
  deriveListFields,
  diffAttachments,
  diffLinks,
  diffTodos,
  extractAttachments,
  extractCoverId,
  extractLabels,
  extractLinks,
  extractTodos,
} from "@/lib/utils";

export type SaveStatus = "idle" | "dirty" | "saving" | "saved";

interface UseAutoSaveOptions {
  editor: Editor | null;
  onSave: (
    payload: DocumentPayload,
    overrideFolderId?: string | null,
  ) => Promise<void> | void;
  delay?: number;
  // note: note baru belum ada di server, jadi todo/link dari konten awal (template) dihitung sebagai baru
  startEmpty?: boolean;
  knownBlockIds?: Set<string>;
  // note: selama sebagian block belum dimuat, dokumen di editor tidak lengkap dan tidak boleh disimpan
  locked?: boolean;
}

export function useAutoSave({
  editor,
  onSave,
  delay = 1500,
  startEmpty = false,
  knownBlockIds,
  locked = false,
}: UseAutoSaveOptions) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baselineRef = useRef<TodoPayload[] | null>(null);
  const linkBaselineRef = useRef<LinkPayload[] | null>(null);
  const attachmentBaselineRef = useRef<AttachmentPayload[] | null>(null);
  const coverBaselineRef = useRef<string | null | undefined>(undefined);
  const blockBaselineRef = useRef<BlockSnapshot[] | null>(null);
  const initialContentRef = useRef<string | null>(null);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (!editor) return;
    if (baselineRef.current === null) baselineRef.current = startEmpty ? [] : extractTodos(editor.getJSON());
    if (linkBaselineRef.current === null) linkBaselineRef.current = startEmpty ? [] : extractLinks(editor.getJSON());
    if (attachmentBaselineRef.current === null) attachmentBaselineRef.current = startEmpty ? [] : extractAttachments(editor.getJSON());
    if (coverBaselineRef.current === undefined) coverBaselineRef.current = startEmpty ? null : extractCoverId(editor.getJSON());
    if (blockBaselineRef.current === null) {
      blockBaselineRef.current = startEmpty
        ? []
        : snapshotOf(extractBlocks(editor.getJSON()), knownBlockIds ?? new Set());
    }
    if (initialContentRef.current === null) initialContentRef.current = editor.getHTML();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, startEmpty]);

  const rebaseline = useCallback(
    (known: Set<string>) => {
      if (!editor) return;
      const json = editor.getJSON();
      baselineRef.current = extractTodos(json);
      linkBaselineRef.current = extractLinks(json);
      attachmentBaselineRef.current = extractAttachments(json);
      coverBaselineRef.current = extractCoverId(json);
      blockBaselineRef.current = snapshotOf(extractBlocks(json), known);
      initialContentRef.current = editor.getHTML();
    },
    [editor],
  );

  const buildPayload = useCallback((): DocumentPayload | null => {
    if (!editor || lockedRef.current) return null;
    const content = editor.getHTML();
    const json = editor.getJSON();
    const todos = extractTodos(json);
    const todoDiff = diffTodos(baselineRef.current ?? [], todos);
    baselineRef.current = todos;
    const links = extractLinks(json);
    const linkDiff = diffLinks(linkBaselineRef.current ?? [], links);
    linkBaselineRef.current = links;
    const attachments = extractAttachments(json);
    const attachmentDiff = diffAttachments(attachmentBaselineRef.current ?? [], attachments);
    attachmentBaselineRef.current = attachments;
    const cover = extractCoverId(json);
    if (cover !== (coverBaselineRef.current ?? null)) attachmentDiff.cover = cover;
    coverBaselineRef.current = cover;
    const labels = extractLabels(json);
    const { preview } = deriveListFields(content);
    const { diff: blockDiff, snapshot } = diffBlocks(
      blockBaselineRef.current ?? [],
      extractBlocks(json),
    );
    blockBaselineRef.current = snapshot;
    return { blockDiff, preview, todos, todoDiff, links, linkDiff, attachments, attachmentDiff, labels };
  }, [editor]);

  // note: used for non-editor changes (e.g. folder picks)
  const triggerSave = useCallback(async (overrideFolderId?: string | null) => {
    if (!editor) return;
    const payload = buildPayload();
    if (!payload) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    dirtyRef.current = false;
    setStatus("saving");
    await onSaveRef.current(payload, overrideFolderId);
    setStatus(dirtyRef.current ? "dirty" : "saved");
    setLastSavedAt(new Date());
  }, [editor, buildPayload]);

  // note: build the current payload and cancel any pending debounced save. Used when another action (archive/pin/secret) persists the note itself, so the editor
  const flushPayload = useCallback((): DocumentPayload | null => {
    if (timerRef.current) clearTimeout(timerRef.current);
    dirtyRef.current = false;
    return buildPayload();
  }, [buildPayload]);

  useEffect(() => {
    if (!editor) return;

    const flush = async () => {
      if (!dirtyRef.current || lockedRef.current) return;
      const currentContent = editor.getHTML();
      if (currentContent === initialContentRef.current) {
        dirtyRef.current = false;
        setStatus("idle");
        return;
      }
      dirtyRef.current = false;
      setStatus("saving");
      const payload = buildPayload();
      if (!payload) return;
      await onSaveRef.current(payload);
      setStatus(dirtyRef.current ? "dirty" : "saved");
      setLastSavedAt(new Date());
    };

    const handleUpdate = () => {
      dirtyRef.current = true;
      setStatus("dirty");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, delay);
    };

    editor.on("update", handleUpdate);
    return () => {
      editor.off("update", handleUpdate);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (dirtyRef.current) {
        const currentContent = editor.getHTML();
        if (currentContent !== initialContentRef.current) {
          dirtyRef.current = false;
          const payload = buildPayload();
          if (payload) void onSaveRef.current(payload);
        }
      }
    };
  }, [editor, delay, buildPayload]);

  return { status, lastSavedAt, triggerSave, flushPayload, rebaseline };
}

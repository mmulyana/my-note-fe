import { IconGripVertical } from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { atom, useAtom, useAtomValue, useSetAtom, useStore } from "jotai";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { Node as ProseMirrorNode, ResolvedPos } from "@tiptap/pm/model";
import {
  isNewNoteAtom,
  hasChangedAtom,
  editingFolderIdAtom,
  editingDocAtom,
  editingIdAtom,
  noteSwitchingAtom,
} from "@/store/document";
import { useAutoSave, type SaveStatus } from "@/hooks/use-autosave";
import { useDocumentActions, type FinalContent } from "@/hooks/use-document-actions";
import { useNoteActions } from "@/hooks/use-note-actions";
import { useDocumentEditor } from "@/hooks/use-editor";
import { useAiEdit } from "@/hooks/use-ai-edit";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { LabelSuggestMenu } from "@/components/editor/label-suggest-menu";
import { TaskMetaMenu } from "@/components/editor/task-meta-menu";
import { AiBubbleMenu } from "@/components/editor/ai-bubble-menu";
import { AiLoader } from "@/components/editor/ai-loader";
import { AiShockwave } from "@/components/editor/ai-shockwave";
import { TableMenu } from "@/components/editor/table-menu";
import {
  SlashMenu,
  type SlashActionId,
  type SlashAnchor,
} from "@/components/editor/slash-menu";
import {
  SlashPopup,
  type SlashPopupView,
} from "@/components/editor/slash-popup";
import type {
  SlashBridge,
  SlashState,
} from "@/components/editor/extensions/slash-command";
import type { BlocksPage, CoverStyle, DocItem, DocumentPayload, IApi, NoteCoverImage } from "@/lib/types";
import { fromBlock } from "@/lib/blocks";
import { request } from "@/lib/api-client";
import { assetUrl, urls } from "@/lib/urls";
import { assertUploadable, pickImage, uploadImageWithThumb } from "@/lib/upload";
import { extractLabels, extractTitle, relative } from "@/lib/utils";

const STATUS_TEXT: Record<SaveStatus, string> = {
  idle: "",
  dirty: "Editing…",
  saving: "Saving…",
  saved: "Saved",
};

const draggable = false;

const TABLE_CONTENT_RULES = [
  {
    id: "excludeTableContent",
    evaluate: ({ $pos, depth }: { $pos: ResolvedPos; depth: number }) => {
      for (let d = depth - 1; d > 0; d--) {
        if ($pos.node(d).type.name === "table") return 1000;
      }
      return 0;
    },
  },
];

export interface NoteEditorApi {
  doc: DocItem;
  editor: ReturnType<typeof useDocumentEditor>;
  folderId: string | null;
  labels: string[];
  updatedText: string;
  menus: ReactNode;
  onFolderChange: (id: string | null) => void;
  isNew: boolean;
  openRelated: (id: string) => Promise<void>;
  switching: boolean;
  addChild: () => Promise<void>;
  moveToParent: (target: MoveTarget | null) => Promise<void>;
  onPinned: () => void;
  onArchive: () => void;
  onSecret: () => void;
  cover: (NoteCoverImage & { src: string; title: string; style: CoverStyle }) | null;
  coverBusy: boolean;
  onCoverChange: (cover: NoteCoverImage | null) => void;
  onCoverPick: () => void;
  onCoverStyle: (style: CoverStyle) => void;
  onDelete: () => void;
  close: () => void;
}

function finalContentOf(
  editor: ReturnType<typeof useDocumentEditor>,
  doc: DocItem,
  loading = false,
): FinalContent {
  if (editor) {
    return { html: editor.getHTML(), json: editor.getJSON(), incomplete: loading || !editor.isEditable };
  }
  // note: untuk note block, doc.content kosong; jangan dianggap note kosong lalu terhapus
  return {
    html: doc.content,
    json: doc.contentJson ?? undefined,
    incomplete: doc.contentVersion === 3,
  };
}

const FIRST_BATCH = 100;
const MAX_BATCH = 400;

function appendBlocks(
  editor: NonNullable<ReturnType<typeof useDocumentEditor>>,
  rows: BlocksPage["blocks"],
) {
  const nodes = rows.map((row) => editor.schema.nodeFromJSON(fromBlock(row)));
  const { state, view } = editor;
  view.dispatch(
    state.tr
      .insert(state.doc.content.size, nodes)
      .setMeta("addToHistory", false)
      .setMeta("preventUpdate", true),
  );
}

export type MoveTarget = Pick<DocItem, "id" | "title" | "folder" | "secret" | "archived">;

export const noteEditorAtom = atom<NoteEditorApi | null>(null);

export function useNoteEditor() {
  return useAtomValue(noteEditorAtom);
}

function useNoteTitle(editor: ReturnType<typeof useDocumentEditor>, loadTick: number) {
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (!editor) return;

    const sync = () => setTitle(extractTitle(editor.getJSON()));

    sync();
    editor.on("update", sync);
    return () => {
      editor.off("update", sync);
    };
  }, [editor, loadTick]);

  return title;
}

function useNoteLabels(editor: ReturnType<typeof useDocumentEditor>, loadTick: number) {
  const [labels, setLabels] = useState<string[]>([]);

  useEffect(() => {
    if (!editor) return;

    const sync = () => {
      const next = extractLabels(editor.getJSON());
      setLabels((prev) =>
        prev.length === next.length && prev.every((n, i) => n === next[i])
          ? prev
          : next,
      );
    };

    sync();
    editor.on("update", sync);
    return () => {
      editor.off("update", sync);
    };
  }, [editor, loadTick]);

  return labels;
}

export function EditorSession({ doc }: { doc: DocItem }) {
  const {
    autoSave,
    closeEditor,
    deleteDoc,
    archiveDoc,
    pinnedDoc,
    secretDoc,
    coverStyleDoc,
    coverDoc,
    openNewChild,
    openRelated: navigateTo,
  } = useDocumentActions();
  const { setFlags, setParent } = useNoteActions();
  const [folderId, setFolderId] = useAtom(editingFolderIdAtom);
  const setDoc = useSetAtom(editingDocAtom);
  const isNew = useAtomValue(isNewNoteAtom);
  const switching = useAtomValue(noteSwitchingAtom) !== null;
  const publish = useSetAtom(noteEditorAtom);
  const isMobile = useIsMobile();

  const [slash, setSlash] = useState<SlashState | null>(null);
  const [popup, setPopup] = useState<{
    view: SlashPopupView;
    anchor: SlashAnchor;
  } | null>(null);
  const slashKeyRef = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const slashBridge = useMemo<SlashBridge>(
    () => ({
      open: setSlash,
      close: () => setSlash(null),
      keyDown: (event) => slashKeyRef.current(event),
    }),
    [],
  );
  const [labelSuggest, setLabelSuggest] = useState<SlashState | null>(null);
  const labelKeyRef = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const labelBridge = useMemo<SlashBridge>(
    () => ({
      open: setLabelSuggest,
      close: () => setLabelSuggest(null),
      keyDown: (event) => labelKeyRef.current(event),
    }),
    [],
  );
  const [taskMeta, setTaskMeta] = useState<SlashState | null>(null);
  const taskMetaKeyRef = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const taskMetaBridge = useMemo<SlashBridge>(
    () => ({
      open: setTaskMeta,
      close: () => setTaskMeta(null),
      keyDown: (event) => taskMetaKeyRef.current(event),
    }),
    [],
  );
  const [loading, setLoading] = useState(doc.blocksCursor != null);
  const [loadTick, setLoadTick] = useState(0);
  const knownBlockIdsRef = useRef(new Set(doc.blockIds ?? []));
  const editor = useDocumentEditor(
    doc.contentJson ?? doc.content,
    slashBridge,
    labelBridge,
    taskMetaBridge,
    !loading,
  );
  const ai = useAiEdit(editor);
  const labels = useNoteLabels(editor, loadTick);
  const title = useNoteTitle(editor, loadTick);
  const store = useStore();

  // note: dibaca sekali saat mount; atom ini jadi false setelah save pertama
  const startedNewRef = useRef(store.get(isNewNoteAtom));

  const folderIdRef = useRef(folderId);
  folderIdRef.current = folderId;
  const save = (payload: DocumentPayload, overrideFolderId?: string | null) =>
    autoSave(
      payload,
      { id: doc.id, parentId: doc.parentId, folderId: folderIdRef.current },
      overrideFolderId,
    );
  const saveRef = useRef(save);
  saveRef.current = save;

  const { status, triggerSave, flushPayload, hasPending, takePending, rebaseline } = useAutoSave({
    editor,
    startEmpty: startedNewRef.current,
    knownBlockIds: knownBlockIdsRef.current,
    locked: loading,
    onSave: save,
  });

  useEffect(() => {
    if (!editor || doc.blocksCursor == null) return;
    let cancelled = false;

    (async () => {
      let cursor: number | null = doc.blocksCursor ?? null;
      let size = FIRST_BATCH;
      try {
        while (cursor != null) {
          const page: IApi<BlocksPage> = await request(
            urls.NoteBlocks(doc.id, cursor, size),
          );
          if (cancelled) return;
          appendBlocks(editor, page.data.blocks);
          page.data.blocks.forEach((b) => knownBlockIdsRef.current.add(b.id));
          cursor = page.data.hasMore ? page.data.nextCursor : null;
          size = Math.min(size * 2, MAX_BATCH);
        }
      } catch (err) {
        // note: tetap terkunci; menyimpan dokumen yang tidak lengkap akan menghapus block yang belum termuat
        console.error("Failed to load the rest of the note:", err);
        return;
      }
      rebaseline(knownBlockIdsRef.current);
      editor.setEditable(true, false);
      setLoading(false);
      setLoadTick((tick) => tick + 1);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  // note: doc atom isnt refreshed by autosave, so track the last save locally
  const [savedAt, setSavedAt] = useState<number | null>(null);
  useEffect(() => {
    if (status === "saved") setSavedAt(Date.now());
  }, [status]);
  const updatedText =
    status === "dirty" || status === "saving"
      ? STATUS_TEXT[status]
      : `Updated ${relative(savedAt ?? doc.updatedAt)}`;

  const onArchive = useCallback(() => {
    const payload = flushPayload();
    if (payload) archiveDoc(payload, !doc.archived);
  }, [flushPayload, archiveDoc, doc]);

  const onPinned = useCallback(() => {
    const payload = flushPayload();
    if (payload) pinnedDoc(payload, !doc.pinned);
  }, [flushPayload, pinnedDoc, doc]);

  const onSecret = useCallback(() => {
    const payload = flushPayload();
    if (payload) secretDoc(payload, !doc.secret);
  }, [flushPayload, secretDoc, doc]);

  const onCoverStyle = useCallback(
    (style: CoverStyle) => {
      const payload = flushPayload();
      if (payload) coverStyleDoc(payload, style);
    },
    [flushPayload, coverStyleDoc],
  );

  const onCoverChange = useCallback(
    (cover: NoteCoverImage | null) => {
      // note: note baru belum punya baris di server, jadi cover ikut simpanan pertamanya
      if (store.get(editingIdAtom) === doc.id && store.get(isNewNoteAtom)) {
        const payload = flushPayload();
        if (payload) void coverDoc(payload, cover);
        return;
      }
      setDoc((prev) => (prev?.id === doc.id ? { ...prev, cover } : prev));
      void setFlags(doc.id, { cover });
    },
    [store, doc.id, flushPayload, coverDoc, setDoc, setFlags],
  );

  const [coverBusy, setCoverBusy] = useState(false);
  const onCoverPick = useCallback(async () => {
    const file = await pickImage();
    if (!file) return;
    setCoverBusy(true);
    try {
      assertUploadable(file);
      const image = await uploadImageWithThumb(file, "notes");
      onCoverChange({ path: image.path, thumbPath: image.thumbPath, position: 50 });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setCoverBusy(false);
    }
  }, [onCoverChange]);

  const onFolderChange = useCallback(
    (id: string | null) => {
      if (doc.parentId) return;
      setFolderId(id);
      // note: an untouched new note isn't on the server yet, the folder goes along with its first save
      if (store.get(isNewNoteAtom) && !store.get(hasChangedAtom) && !hasPending()) return;
      triggerSave(id);
    },
    [doc.parentId, setFolderId, triggerSave, hasPending, store],
  );

  const saveBeforeLeaving = useCallback(async () => {
    const payload = takePending();
    if (payload) await saveRef.current(payload);
  }, [takePending]);

  const openRelated = useCallback(
    async (id: string) => {
      await saveBeforeLeaving();
      await navigateTo(id, finalContentOf(editor, doc, loading));
    },
    [saveBeforeLeaving, navigateTo, editor, doc, loading],
  );

  const addChild = useCallback(async () => {
    await saveBeforeLeaving();
    const parent = {
      id: doc.id,
      title: doc.title,
      folderId,
      folder: doc.folder,
      secret: doc.secret,
      archived: doc.archived,
    };
    openNewChild(parent);
  }, [saveBeforeLeaving, openNewChild, doc, folderId]);

  const moveToParent = useCallback(
    async (target: MoveTarget | null) => {
      await saveBeforeLeaving();
      await setParent(doc.id, target?.id ?? null);
      setDoc((prev) =>
        prev
          ? {
              ...prev,
              parentId: target?.id ?? null,
              parent: target ? { id: target.id, title: target.title ?? "" } : null,
              ...(target
                ? {
                    folder: target.folder ?? null,
                    folderId: target.folder?.id ?? null,
                    secret: target.secret,
                    archived: target.archived,
                  }
                : {}),
            }
          : prev,
      );
      if (target) setFolderId(target.folder?.id ?? null);
    },
    [saveBeforeLeaving, setParent, doc.id, setDoc, setFolderId],
  );

  const handleSlashPick = (id: SlashActionId, anchor: SlashAnchor) => {
    if (id === "pin") {
      onPinned();
      return;
    }
    setPopup({ view: id, anchor });
  };

  const gripRef = useRef<HTMLDivElement>(null);
  const handleDragNodeChange = useCallback(
    ({ node }: { node: ProseMirrorNode | null }) => {
      const grip = gripRef.current;
      if (!grip) return;
      if (node) grip.setAttribute("data-node-type", node.type.name);
      else grip.removeAttribute("data-node-type");
      if (node?.type.name === "heading") {
        grip.setAttribute("data-node-level", String(node.attrs.level));
      } else {
        grip.removeAttribute("data-node-level");
      }
    },
    [],
  );

  const close = useCallback(
    () => closeEditor(finalContentOf(editor, doc, loading), { pending: takePending() }),
    [takePending, editor, closeEditor, doc, loading],
  );

  const menus = (
    <>
      {editor && (
        <AiBubbleMenu
          editor={editor}
          onRun={ai.run}
          busy={ai.status === "streaming"}
        />
      )}
      {editor && <TableMenu editor={editor} />}
      {editor && (
        <SlashMenu
          editor={editor}
          state={slash}
          pinned={!!doc.pinned}
          keyHandlerRef={slashKeyRef}
          onPick={handleSlashPick}
        />
      )}
      {editor && popup && (
        <SlashPopup
          editor={editor}
          anchor={popup.anchor}
          view={popup.view}
          onClose={() => setPopup(null)}
          onAiSubmit={(prompt) => ai.run("ask", prompt)}
          folderId={folderId}
          onFolderChange={onFolderChange}
        />
      )}
      {editor && (
        <LabelSuggestMenu
          editor={editor}
          state={labelSuggest}
          keyHandlerRef={labelKeyRef}
        />
      )}
      {editor && (
        <TaskMetaMenu
          editor={editor}
          state={taskMeta}
          keyHandlerRef={taskMetaKeyRef}
        />
      )}
      {editor && <AiShockwave editor={editor} status={ai.status} />}
      {editor && (
        <AiLoader
          editor={editor}
          origin={ai.origin}
          status={ai.status}
          error={ai.error}
          onStop={ai.stop}
          onKeep={ai.keep}
          onUndo={ai.undo}
        />
      )}
      {draggable && editor && !isMobile && (
        <DragHandle
          editor={editor}
          // edge detection deducts 500×depth near a node's top/left edge,
          // which excludes one-line task items (depth 2) entirely
          nested={{ edgeDetection: "none", rules: TABLE_CONTENT_RULES }}
          onNodeChange={handleDragNodeChange}
        >
          <div ref={gripRef} className="drag-handle-btn" title="Drag to move">
            <IconGripVertical size={13} />
          </div>
        </DragHandle>
      )}
    </>
  );

  useLayoutEffect(() => {
    publish({
      doc,
      editor,
      folderId,
      labels,
      updatedText,
      menus,
      onFolderChange,
      isNew,
      openRelated,
      switching,
      addChild,
      moveToParent,
      onPinned,
      onArchive,
      onSecret,
      cover: doc.cover
        ? {
            ...doc.cover,
            src: assetUrl(doc.cover.thumbPath) ?? "",
            title,
            style: doc.coverStyle ?? "banner",
          }
        : null,
      coverBusy,
      onCoverChange,
      onCoverPick,
      onCoverStyle,
      onDelete: deleteDoc,
      close,
    });
  });

  useLayoutEffect(() => () => publish(null), [publish]);

  return null;
}

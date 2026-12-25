import { useEffect } from "react";
import { useAtom, useAtomValue } from "jotai";
import { noteModalOpenAtom, noteViewAtom } from "@/store/document";
import { IconMaximize, IconPhoto, IconPin, IconPinFilled } from "@tabler/icons-react";
import { morphToNotePage } from "@/lib/note-page-morph";
import { cn } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";
import { EditorBody } from ".";
import { useNoteEditor } from "./session";
import { NoteDropdown } from "./note-dropdown";
import { CoverHeader } from "./cover-header";
import { ParentCrumb, SubNotesCards, SubNotesToggle } from "./sub-notes";

export function NoteModal() {
  const note = useNoteEditor();
  const open = useAtomValue(noteModalOpenAtom);
  const [view, setView] = useAtom(noteViewAtom);
  const panelOpen = view === "children" && (note?.doc.children?.length ?? 0) > 0;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isNotePage = pathname.startsWith("/note/");
  const close = note?.close;

  useEffect(() => {
    if (!close || isNotePage) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (panelOpen) setView("note");
      else close();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [close, isNotePage, panelOpen, setView]);

  if (!open || isNotePage) return null;

  return (
    <div
      data-note-backdrop
      className="main-layout fixed inset-0 z-50 flex justify-center bg-black/55 backdrop-blur-[3px] animate-[modal-backdrop-in_0.15s_cubic-bezier(0.23,1,0.32,1)] overflow-y-auto items-start pt-[max(48px,8vh)] px-4 pb-4"
      onMouseDown={note?.close}
    >
      <div className="relative flex w-full max-w-140 flex-col">
      <div
        data-shockwave-host
        data-note-modal
        className="group/note relative bg-surface animate-[modal-in_0.18s_cubic-bezier(0.23,1,0.32,1)] w-full rounded-[16px] shadow-card-lg"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {note ? (
        <div
          key={note.doc.id}
          className={cn(
            "transition-opacity duration-150",
            note.switching && "pointer-events-none opacity-50",
          )}
          aria-busy={note.switching}
        >
        <CoverHeader className="rounded-t-[16px]" />
        <header className="flex items-center gap-2 px-[18px] pt-[14px] pb-2.5">
          {note.doc.parent && <ParentCrumb />}
          <span className="min-w-0 truncate text-[11px] text-ink-3">
            {note.updatedText}
          </span>
          {!note.cover && (
            <button
              type="button"
              onClick={note.onCoverPick}
              disabled={note.coverBusy}
              className={cn(
                "flex h-6 flex-none cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] text-ink-3 outline-none transition-[opacity,background,color] hover:bg-surface-hi hover:text-ink focus-visible:opacity-100",
                !note.coverBusy && "opacity-0 group-hover/note:opacity-100",
              )}
            >
              <IconPhoto size={13} />
              {note.coverBusy ? "Uploading" : "Add cover"}
            </button>
          )}
          <div className="ml-auto flex items-center gap-1 shrink-0">
            <SubNotesToggle />
            <button
              type="button"
              onClick={note.onPinned}
              className={cn(
                "grid place-items-center w-7 h-7 rounded-lg text-ink-3 transition-[background,color] duration-150 hover:bg-surface-hi hover:text-ink focus-visible:bg-surface-hi focus-visible:text-ink outline-none cursor-pointer",
                note.doc.pinned && "text-amber-500 hover:text-amber-500 focus-visible:text-amber-500",
              )}
              aria-pressed={Boolean(note.doc.pinned)}
              aria-label={note.doc.pinned ? "Unpin note" : "Pin note"}
              title={note.doc.pinned ? "Unpin note" : "Pin note"}
            >
              {note.doc.pinned ? <IconPinFilled size={15} /> : <IconPin size={15} />}
            </button>
            <button
              type="button"
              onClick={() => void morphToNotePage(() => navigate(`/note/${note.doc.id}`))}
              className="grid place-items-center w-7 h-7 rounded-lg text-ink-3 transition-[background,color] duration-150 hover:bg-surface-hi hover:text-ink focus-visible:bg-surface-hi focus-visible:text-ink outline-none cursor-pointer"
              aria-label="Open as page"
              title="Open as page"
            >
              <IconMaximize size={15} />
            </button>
            <NoteDropdown
              folderAlways
              folderId={note.folderId}
              onFolderChange={note.onFolderChange}
              folderLocked={Boolean(note.doc.parent)}
              moveTo={
                note.isNew
                  ? undefined
                  : {
                      noteId: note.doc.id,
                      currentParentId: note.doc.parentId,
                      onMove: note.moveToParent,
                    }
              }
              onAddSubNote={note.isNew ? undefined : note.addChild}
              onDelete={note.onDelete}
              onArchive={note.onArchive}
              onSecret={note.onSecret}
              secret={note.doc.secret}
              cover={note.cover}
              onAddCover={note.onCoverPick}
              onCoverStyle={note.onCoverStyle}
            />
          </div>
        </header>
        <div>
          <div className="flex flex-col gap-2.5 px-[18px] pt-0 pb-3.5">
            <EditorBody />
          </div>
        </div>
        </div>
        ) : (
          <div className="h-48" aria-busy />
        )}
      </div>
      {panelOpen && (
        <aside
          className="thin-scroll absolute right-2 top-14 z-20 max-h-[70vh] w-64 overflow-y-auto animate-[panel-emerge_0.2s_cubic-bezier(0.23,1,0.32,1)] min-[1180px]:top-0 min-[1180px]:right-auto min-[1180px]:left-full min-[1180px]:ml-3"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <SubNotesCards />
        </aside>
      )}
      </div>
    </div>
  );
}

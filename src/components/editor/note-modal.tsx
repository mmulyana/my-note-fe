import { useEffect } from "react";
import { useAtom, useAtomValue } from "jotai";
import { noteModalOpenAtom, noteSurfaceAtom, noteViewAtom } from "@/store/document";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { EditorBody } from ".";
import { useNoteEditor } from "./session";
import { NoteHeader } from "./note-header";
import { CoverHeader } from "./cover-header";
import { SubNotesCards } from "./sub-notes";

export function NoteModal() {
  const note = useNoteEditor();
  const open = useAtomValue(noteModalOpenAtom);
  const [view, setView] = useAtom(noteViewAtom);
  const panelOpen = view === "children" && (note?.doc.children?.length ?? 0) > 0;
  const inPane = useAtomValue(noteSurfaceAtom) === "pane";
  const { pathname } = useLocation();
  const isNotePage = pathname.startsWith("/note/");
  const close = note?.close;

  useEffect(() => {
    if (!close || isNotePage) return;
    const handler = (e: KeyboardEvent) => {
      // note: menu dan dialog di atas note memakai Escape untuk menutup dirinya sendiri
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (panelOpen) setView("note");
      else close();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [close, isNotePage, panelOpen, setView]);

  if (!open || isNotePage || inPane) return null;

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
        <NoteHeader note={note} subNotesToggle />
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

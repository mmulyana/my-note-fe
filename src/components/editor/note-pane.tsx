import { useLayoutEffect, useRef } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { IconPlus } from "@tabler/icons-react";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { cn } from "@/lib/utils";
import { noteModalOpenAtom, noteSurfaceAtom } from "@/store/document";
import { EditorBody } from ".";
import { CoverHeader } from "./cover-header";
import { NoteHeader } from "./note-header";
import { useNoteEditor } from "./session";
import { SubNotesCards } from "./sub-notes";

let mountedPanes = 0;

export function NotePane() {
  const note = useNoteEditor();
  const open = useAtomValue(noteModalOpenAtom);
  const setSurface = useSetAtom(noteSurfaceAtom);
  const closeRef = useRef(note?.close);
  closeRef.current = note?.close;

  useLayoutEffect(() => {
    mountedPanes++;
    setSurface("pane");
    return () => {
      mountedPanes--;
      // note: ditunda supaya remount tidak ikut menutup note, dan note yang pindah ke halaman penuh harus tetap terbuka
      setTimeout(async () => {
        if (mountedPanes > 0) return;
        if (!window.location.pathname.startsWith("/note/")) await closeRef.current?.();
        if (mountedPanes === 0) setSurface("modal");
      }, 0);
    };
  }, [setSurface]);

  if (!open || !note) return open ? <div className="flex-1" aria-busy /> : <EmptyPane />;

  return (
    <div
      data-shockwave-host
      data-note-modal
      // note: ketikan selama note berikutnya dimuat akan tersimpan ke note yang salah, jadi panelnya dikunci
      inert={note.switching}
      aria-busy={note.switching}
      className={cn(
        "group/note relative flex min-w-0 flex-1 flex-col transition-opacity duration-150",
        note.switching && "opacity-50",
      )}
    >
      <NoteHeader note={note} className="flex-none pl-6 pr-4 py-2.5" />
      <div
        key={note.doc.id}
        data-note-backdrop
        className="thin-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-10"
      >
        <div className="mx-auto flex w-full max-w-180 flex-col gap-2.5">
          <CoverHeader className="rounded-[16px]" />
          <EditorBody />
          <div className="mt-2">
            <SubNotesCards layout="grid" hideWhenEmpty />
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyPane() {
  const { openNew } = useDocumentActions();

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-6 text-center">
      <div
        aria-hidden
        className="mb-6 grid size-37 place-items-center rounded-full border border-dashed border-line-2"
      >
        <div className="relative h-20 w-17">
          <div className="absolute inset-0 -rotate-6 rounded-[8px] bg-surface-hi opacity-60" />
          <div className="absolute inset-0 flex rotate-6 flex-col gap-2 rounded-[8px] border border-line bg-surface-hi p-3 shadow-card">
            <span className="h-1.5 w-6 rounded-full bg-ink-3/70" />
            <span className="mt-1 h-1 w-full rounded-full bg-ink-3/40" />
            <span className="h-1 w-full rounded-full bg-ink-3/40" />
            <span className="h-1 w-3/5 rounded-full bg-ink-3/40" />
          </div>
        </div>
      </div>
      <p className="text-sm font-medium text-ink">It's empty here</p>
      <p className="mt-0.5 text-[13px] text-ink-3">Choose a note to view it</p>
      <button
        type="button"
        onClick={openNew}
        className="mt-4 flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] bg-surface-hi pl-2 pr-3 text-[13px] font-medium text-ink outline-none transition-colors hover:bg-line-2 focus-visible:ring-2 focus-visible:ring-brand"
      >
        <IconPlus size={15} />
        New note
      </button>
    </div>
  );
}

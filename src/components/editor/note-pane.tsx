import { useLayoutEffect, useRef } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { IconPlus } from "@tabler/icons-react";
import { AllNotesIcon } from "@/components/icons";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { NOTE_TEMPLATES } from "@/lib/note-templates";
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

const emptyButton =
  "flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] bg-surface-hi pl-2 pr-3 text-[13px] font-medium text-ink outline-none transition-colors hover:bg-line-2 focus-visible:ring-2 focus-visible:ring-brand [&_svg]:text-ink-2";

const dailyPlan = NOTE_TEMPLATES.find(({ id }) => id === "daily-plan");

function EmptyPane() {
  const { openNew, openNewWith } = useDocumentActions();

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-6 text-center">
      <EmptyIllustration />
      <p className="mt-8 text-[14px] font-medium text-ink">It's empty here</p>
      <p className="mt-1 text-[13px] text-ink-3">Choose a note to view details</p>
      <div className="mt-4 flex gap-2.5">
        <button type="button" onClick={openNew} className={emptyButton}>
          <IconPlus size={15} />
          New note
        </button>
        {dailyPlan && (
          <button
            type="button"
            onClick={() => openNewWith(dailyPlan.build())}
            className={emptyButton}
          >
            <dailyPlan.icon size={15} />
            {dailyPlan.label}
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyIllustration() {
  const sheet = "absolute inset-0 rounded-[9px]";
  return (
    <div aria-hidden className="relative grid size-38 place-items-center">
      <svg viewBox="0 0 152 152" fill="none" className="absolute inset-0 text-line-2">
        <circle cx="76" cy="76" r="75" stroke="currentColor" strokeDasharray="7 6" />
      </svg>
      <div className="relative h-21 w-18">
        <div className={cn(sheet, "-rotate-4 bg-surface-hi opacity-50")} />
        <div
          className={cn(
            sheet,
            "flex rotate-5 flex-col bg-linear-to-b from-[color-mix(in_oklab,var(--surface-hi),var(--ink)_9%)] to-surface-hi p-2.5 shadow-card",
          )}
        >
          <AllNotesIcon className="size-3.5 text-ink-3" />
          <span className="mt-3 h-1.5 w-9 rounded-full bg-ink/18" />
          <span className="mt-2 h-1.5 w-full rounded-full bg-ink/14" />
          <span className="mt-2 h-1.5 w-11 rounded-full bg-ink/8" />
        </div>
      </div>
    </div>
  );
}

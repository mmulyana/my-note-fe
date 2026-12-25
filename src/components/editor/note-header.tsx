import { IconMaximize, IconPhoto, IconPin, IconPinFilled } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { morphToNotePage } from "@/lib/note-page-morph";
import { cn } from "@/lib/utils";
import { NoteDropdown } from "./note-dropdown";
import type { NoteEditorApi } from "./session";
import { ParentCrumb, SubNotesToggle } from "./sub-notes";

const iconButton =
  "grid place-items-center w-7 h-7 rounded-lg text-ink-3 transition-[background,color] duration-150 hover:bg-surface-hi hover:text-ink focus-visible:bg-surface-hi focus-visible:text-ink outline-none cursor-pointer";

interface NoteHeaderProps {
  note: NoteEditorApi;
  subNotesToggle?: boolean;
  className?: string;
}

export function NoteHeader({ note, subNotesToggle, className }: NoteHeaderProps) {
  const navigate = useNavigate();
  const pinLabel = note.doc.pinned ? "Unpin note" : "Pin note";

  return (
    <header className={cn("flex items-center gap-2 px-[18px] pt-[14px] pb-2.5", className)}>
      {note.doc.parent && <ParentCrumb />}
      <span className="min-w-0 truncate text-[11px] text-ink-3">{note.updatedText}</span>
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
        {subNotesToggle && <SubNotesToggle />}
        <button
          type="button"
          onClick={note.onPinned}
          className={cn(
            iconButton,
            note.doc.pinned && "text-amber-500 hover:text-amber-500 focus-visible:text-amber-500",
          )}
          aria-pressed={Boolean(note.doc.pinned)}
          aria-label={pinLabel}
          title={pinLabel}
        >
          {note.doc.pinned ? <IconPinFilled size={15} /> : <IconPin size={15} />}
        </button>
        <button
          type="button"
          onClick={() => void morphToNotePage(() => navigate(`/note/${note.doc.id}`))}
          className={iconButton}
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
  );
}

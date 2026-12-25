import { useState, type ReactNode } from "react";
import { useSetAtom, useStore } from "jotai";
import { IconChecks, IconSubtask, IconTemplate } from "@tabler/icons-react";
import { MoveToDialog } from "@/components/editor/move-to-dialog";
import { SaveTemplateDialog } from "@/components/editor/save-template-dialog";
import { noteEditorAtom, type MoveTarget } from "@/components/editor/session";
import {
  ArchiveIcon,
  LockIcon,
  LockOpenIcon,
  TrashIcon,
} from "@/components/icons";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useNoteActions } from "@/hooks/use-note-actions";
import type { DocItem } from "@/lib/types";
import { selectedNoteIdsAtom } from "@/store/home-view";

interface NoteContextMenuProps {
  doc: DocItem;
  disabled?: boolean;
  children: ReactNode;
}

const itemClass =
  "flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50";

export function NoteContextMenu({ doc, disabled, children }: NoteContextMenuProps) {
  const { setFlags, setParent, remove } = useNoteActions();
  const setSelected = useSetAtom(selectedNoteIdsAtom);
  const store = useStore();
  const move = (target: MoveTarget | null) => {
    const open = store.get(noteEditorAtom);
    return open?.doc.id === doc.id
      ? open.moveToParent(target)
      : setParent(doc.id, target?.id ?? null);
  };
  const [moveOpen, setMoveOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);

  if (disabled) return <>{children}</>;

  return (
    <>
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-40 bg-surface border-line-2 rounded-md shadow-card-lg py-1 px-0">
        <ContextMenuItem className={itemClass} onSelect={() => setMoveOpen(true)}>
          <IconSubtask className="size-3.5" />
          Move to…
        </ContextMenuItem>
        <ContextMenuItem className={itemClass} onSelect={() => setTemplateOpen(true)}>
          <IconTemplate className="size-3.5" />
          Save as template
        </ContextMenuItem>
        <ContextMenuItem
          className={itemClass}
          onSelect={() => setSelected([doc.id])}
        >
          <IconChecks size={14} />
          Select
        </ContextMenuItem>
        <ContextMenuItem
          className={itemClass}
          onSelect={() => setFlags(doc.id, { archived: !doc.archived })}
        >
          <ArchiveIcon className="size-3.5" />
          Archive
        </ContextMenuItem>
        <ContextMenuItem
          className={itemClass}
          onSelect={() => setFlags(doc.id, { secret: !doc.secret })}
        >
          {doc.secret ? (
            <LockOpenIcon className="size-3.5" />
          ) : (
            <LockIcon className="size-3.5" />
          )}
          {doc.secret ? "Open" : "Hide"}
        </ContextMenuItem>
        <ContextMenuItem
          variant="destructive"
          className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer"
          onSelect={() => remove(doc.id)}
        >
          <TrashIcon className="size-3.5" />
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
    <SaveTemplateDialog
      open={templateOpen}
      onOpenChange={setTemplateOpen}
      noteId={doc.id}
      defaultName={doc.title}
    />
    <MoveToDialog
      open={moveOpen}
      onOpenChange={setMoveOpen}
      noteId={doc.id}
      currentParentId={doc.parentId}
      onMove={move}
    />
    </>
  );
}

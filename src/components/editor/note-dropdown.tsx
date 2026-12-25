import { useState } from "react";
import {
  IconChevronLeft,
  IconDots,
  IconPhoto,
  IconPlus,
  IconSubtask,
  IconTemplate,
} from "@tabler/icons-react";
import {
  ArchiveIcon,
  LockIcon,
  LockOpenIcon,
  TrashIcon,
} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FolderPicker } from "@/components/editor/folder-picker";
import { ThumbnailStyleDialog } from "@/components/editor/thumbnail-style-dialog";
import { MoveToDialog } from "@/components/editor/move-to-dialog";
import { SaveTemplateDialog } from "@/components/editor/save-template-dialog";
import type { MoveTarget } from "@/components/editor/session";
import type { CoverStyle } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NoteDropdownProps {
  moveTo?: {
    noteId: string;
    currentParentId?: string | null;
    onMove: (target: MoveTarget | null) => Promise<void>;
  };
  folderLocked?: boolean;
  folderAlways?: boolean;
  onAddSubNote?: () => void;
  onDelete?: () => void;
  onArchive?: () => void;
  onSecret?: () => void;
  className?: string;
  iconSize?: number;
  secret?: boolean;
  cover?: { src: string; title: string; style: CoverStyle; position: number } | null;
  onAddCover?: () => void;
  onCoverStyle?: (style: CoverStyle) => void;
  folderId?: string | null;
  onFolderChange?: (id: string | null) => void;
  labels?: string[];
}

export function NoteDropdown({
  moveTo,
  folderLocked,
  folderAlways,
  onAddSubNote,
  onDelete,
  onArchive,
  onSecret,
  className,
  iconSize = 15,
  secret,
  cover,
  onAddCover,
  onCoverStyle,
  folderId,
  onFolderChange,
}: NoteDropdownProps) {
  const [styleOpen, setStyleOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [panel, setPanel] = useState<"main" | "folder">("main");

  const mainPanel = (
    <div className="w-1/2 shrink-0">
      {onFolderChange && (
        <div className={folderAlways ? undefined : "md:hidden"}>
          <FolderPicker
            variant="trigger"
            selectedId={folderId ?? null}
            onChange={() => {}}
            disabled={folderLocked}
            onRequestOpen={() => setPanel("folder")}
          />
        </div>
      )}

      {cover && onCoverStyle && (
        <DropdownMenuItem
          className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
          onClick={(e) => {
            e.stopPropagation();
            setStyleOpen(true);
          }}
        >
          <IconPhoto className="size-3.5" />
          Thumbnail style
        </DropdownMenuItem>
      )}

      {!cover && onAddCover && (
        <DropdownMenuItem
          className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
          onClick={(e) => {
            e.stopPropagation();
            onAddCover();
          }}
        >
          <IconPhoto className="size-3.5" />
          Add cover
        </DropdownMenuItem>
      )}

      {onAddSubNote && (
        <DropdownMenuItem
          className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
          onClick={(e) => {
            e.stopPropagation();
            onAddSubNote();
          }}
        >
          <IconPlus className="size-3.5" />
          Add sub-note
        </DropdownMenuItem>
      )}

      {moveTo && (
        <DropdownMenuItem
          className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
          onClick={(e) => {
            e.stopPropagation();
            setMoveOpen(true);
          }}
        >
          <IconSubtask className="size-3.5" />
          Move to…
        </DropdownMenuItem>
      )}

      {moveTo && (
        <DropdownMenuItem
          className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
          onClick={(e) => {
            e.stopPropagation();
            setTemplateOpen(true);
          }}
        >
          <IconTemplate className="size-3.5" />
          Save as template
        </DropdownMenuItem>
      )}

      <DropdownMenuItem
        className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
        onClick={(e) => {
          e.stopPropagation();
          onArchive?.();
        }}
      >
        <ArchiveIcon className="size-3.5" />
        Archive
      </DropdownMenuItem>

      <DropdownMenuItem
        className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
        onClick={(e) => {
          e.stopPropagation();
          onSecret?.();
        }}
      >
        {secret ? (
          <LockOpenIcon className="size-3.5" />
        ) : (
          <LockIcon className="size-3.5" />
        )}
        {secret ? "Open" : "Hide"}
      </DropdownMenuItem>

      <DropdownMenuItem
        variant="destructive"
        className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onDelete?.();
        }}
      >
        <TrashIcon className="size-3.5" />
        Delete
      </DropdownMenuItem>
    </div>
  );

  const folderPanel = panel === "folder" && (
    <div className="w-1/2 shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setPanel("main");
        }}
        className="flex min-h-7 w-full items-center gap-1.5 rounded-none px-2 py-1.5 text-[13px] text-ink-2 cursor-pointer hover:bg-accent focus:bg-accent outline-hidden"
      >
        <IconChevronLeft className="size-3.5 shrink-0" />
        Folder
      </button>
      {onFolderChange && (
        <FolderPicker
          variant="list"
          selectedId={folderId ?? null}
          onChange={onFolderChange}
          disabled={folderLocked}
        />
      )}
    </div>
  );

  return (
    <>
      <DropdownMenu
        onOpenChange={(open) => {
          if (!open) setPanel("main");
        }}
      >
        <DropdownMenuTrigger
          className={cn(
            "grid place-items-center w-7 h-7 max-md:w-10 max-md:h-10 rounded-lg text-ink-3 transition-[background,color] duration-150 hover:bg-surface-hi hover:text-ink focus-visible:bg-surface-hi focus-visible:text-ink data-[state=open]:bg-surface-hi data-[state=open]:text-ink outline-none",
            className,
          )}
          aria-label="Note options"
          onClick={(e) => e.stopPropagation()}
        >
          <IconDots size={iconSize} className="max-md:size-5" />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-44 h-fit bg-surface border-line-2 rounded-md shadow-card-lg py-1 px-0"
        >
          <div className="overflow-hidden">
            <div
              className="flex w-[200%] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)]"
              style={{
                transform:
                  panel === "main" ? "translateX(0%)" : "translateX(-50%)",
              }}
            >
              {mainPanel}
              {folderPanel}
            </div>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {moveTo && (
        <MoveToDialog
          open={moveOpen}
          onOpenChange={setMoveOpen}
          noteId={moveTo.noteId}
          currentParentId={moveTo.currentParentId}
          onMove={moveTo.onMove}
        />
      )}

      {moveTo && (
        <SaveTemplateDialog
          open={templateOpen}
          onOpenChange={setTemplateOpen}
          noteId={moveTo.noteId}
          defaultName={cover?.title}
        />
      )}

      {cover && onCoverStyle && (
        <ThumbnailStyleDialog
          open={styleOpen}
          onOpenChange={setStyleOpen}
          src={cover.src}
          title={cover.title}
          position={cover.position}
          value={cover.style}
          onChange={onCoverStyle}
        />
      )}
    </>
  );
}

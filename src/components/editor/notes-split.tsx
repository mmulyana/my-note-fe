import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useAtom, useAtomValue } from "jotai";
import { IconLock, IconPinFilled } from "@tabler/icons-react";
import { useDocumentActions } from "@/hooks/use-document-actions";
import type { DocItem } from "@/lib/types";
import { assetUrl } from "@/lib/urls";
import { cn, relativeShort } from "@/lib/utils";
import { editingIdAtom, noteSwitchingAtom } from "@/store/document";
import { NOTE_DRAG_TYPE, selectedNoteIdsAtom } from "@/store/home-view";
import { NoteContextMenu } from "./note-context-menu";
import { NotePane } from "./note-pane";

interface NotesSplitProps {
  docs: DocItem[];
  empty: ReactNode;
  sentinel: ReactNode;
}

const cardClass = "flex overflow-hidden rounded-[16px] border border-line bg-surface";

export function NotesSplit({ docs, empty, sentinel }: NotesSplitProps) {
  return (
    <div data-notes-split className="absolute inset-2 top-12 flex gap-2">
      <div className={cn(cardClass, "w-80 flex-none xl:w-88")}>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-2">
          {docs.length === 0 && empty}
          <div className="flex flex-col">
            {docs.map((doc) => (
              <NoteRow key={doc.id} doc={doc} />
            ))}
          </div>
          {sentinel}
        </div>
      </div>
      <div className={cn(cardClass, "min-w-0 flex-1")}>
        <NotePane />
      </div>
    </div>
  );
}

function textLines(preview: string): string[] {
  const { body } = new DOMParser().parseFromString(preview, "text/html");
  return Array.from(body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,pre,td,th"))
    .map((el) => el.textContent?.replace(/\s+/g, " ").trim() ?? "")
    .filter(Boolean);
}

function NoteRow({ doc }: { doc: DocItem }) {
  const { openNote } = useDocumentActions();
  const editingId = useAtomValue(editingIdAtom);
  const switchingId = useAtomValue(noteSwitchingAtom);
  const [selectedIds, setSelectedIds] = useAtom(selectedNoteIdsAtom);
  const ref = useRef<HTMLButtonElement>(null);

  const selecting = selectedIds.length > 0;
  const selected = selectedIds.includes(doc.id);
  const active = (switchingId ?? editingId) === doc.id;
  const secret = Boolean(doc.folder?.secret || doc.secret);
  const { total, done } = doc.todoSummary;
  const lines = useMemo(() => textLines(doc.preview), [doc.preview]);
  const title = doc.title?.trim() || lines[0] || "Untitled";
  const excerpt = (lines[0] === title ? lines.slice(1) : lines).join(" ");

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const handleClick = () => {
    if (!selecting) {
      openNote(doc.id);
      return;
    }
    setSelectedIds((ids) =>
      ids.includes(doc.id) ? ids.filter((id) => id !== doc.id) : [...ids, doc.id],
    );
  };

  return (
    <NoteContextMenu doc={doc} disabled={selecting}>
      <button
        ref={ref}
        type="button"
        onClick={handleClick}
        aria-current={active || undefined}
        draggable={selected}
        onDragStart={(e) => {
          e.dataTransfer.setData(NOTE_DRAG_TYPE, JSON.stringify(selectedIds));
          e.dataTransfer.effectAllowed = "move";
        }}
        className={cn(
          "relative flex w-full cursor-pointer gap-3 rounded-[10px] px-3 py-3 text-left outline-none transition-colors hover:bg-ink/4 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand",
          "not-last:after:absolute not-last:after:inset-x-3 not-last:after:bottom-0 not-last:after:h-px not-last:after:bg-line",
          active && "bg-ink/8 hover:bg-ink/8",
          selected && "ring-2 ring-inset ring-brand",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            className={cn(
              "truncate text-[14px] font-semibold text-ink",
              secret && "select-none blur-[4px]",
            )}
          >
            {title}
          </span>
          {excerpt && (
            <span
              className={cn(
                "mt-0.5 line-clamp-2 text-[13px] leading-[1.45] text-ink-2",
                secret && "select-none blur-[4px]",
              )}
            >
              {excerpt}
            </span>
          )}
          <span className="mt-1.5 flex items-center gap-2 text-[12px] text-ink-3 tabular-nums">
            {doc.pinned && <IconPinFilled size={12} aria-label="Pinned" />}
            {secret && <IconLock size={12} aria-label="Secret" />}
            {relativeShort(doc.updatedAt)}
            {total > 0 && (
              <span title={`${done} of ${total} tasks done`}>
                {done}/{total} tasks
              </span>
            )}
          </span>
        </span>
        {doc.cover && !secret && (
          <img
            src={assetUrl(doc.cover.thumbPath)}
            alt=""
            loading="lazy"
            draggable={false}
            className="size-16 flex-none rounded-[8px] object-cover"
            style={{ objectPosition: `50% ${doc.cover.position}%` }}
          />
        )}
      </button>
    </NoteContextMenu>
  );
}

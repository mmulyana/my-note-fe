import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { IconLock, IconStack2 } from "@tabler/icons-react";
import { SearchBar } from "@/components/common/search-bar";
import { AllNotesIcon, FolderIcon } from "@/components/icons";
import { useDocumentActions } from "@/hooks/use-document-actions";
import type { DocItem } from "@/lib/types";
import { assetUrl } from "@/lib/urls";
import { cn, relativeShort } from "@/lib/utils";
import { editingIdAtom, noteSwitchingAtom } from "@/store/document";
import { NOTE_DRAG_TYPE, selectedNoteIdsAtom } from "@/store/home-view";
import { searchQueryAtom } from "@/store/search";
import { NoteContextMenu } from "./note-context-menu";
import { NotePane } from "./note-pane";
import { TodoProgress } from "./todo-progress";

interface NotesSplitProps {
  docs: DocItem[];
  hasMore: boolean;
  empty: ReactNode;
  sentinel: ReactNode;
}

export function NotesSplit({ docs, hasMore, empty, sentinel }: NotesSplitProps) {
  const setQuery = useSetAtom(searchQueryAtom);
  // note: kolom pencarian hanya ada di mode ini, jadi filter yang tertinggal tidak bisa dihapus dari mode lain
  useEffect(() => () => setQuery(""), [setQuery]);

  const pinned = docs.filter((doc) => doc.pinned);
  const others = docs.filter((doc) => !doc.pinned);

  return (
    <div className="flex h-full overflow-hidden rounded-[16px] border border-line">
      <div className="flex w-80 flex-none flex-col border-r border-line xl:w-90">
        <div className="flex-none p-3 pb-2">
          <SearchBar />
        </div>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {docs.length === 0 && empty}
          <Section title="Pinned" count={`${pinned.length}`} docs={pinned} />
          <Section
            title="Notes"
            count={`${others.length}${hasMore ? "+" : ""}`}
            docs={others}
          />
          {sentinel}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 bg-surface">
        <NotePane />
      </div>
    </div>
  );
}

function Section({ title, count, docs }: { title: string; count: string; docs: DocItem[] }) {
  if (docs.length === 0) return null;
  return (
    <section className="pt-3">
      <h2 className="px-2 pb-1.5 text-[12.5px] text-ink-3 tabular-nums">
        {title} [{count}]
      </h2>
      <div className="flex flex-col gap-0.5">
        {docs.map((doc) => (
          <NoteRow key={doc.id} doc={doc} />
        ))}
      </div>
    </section>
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
          "flex w-full cursor-pointer items-center gap-3 rounded-[10px] p-2 text-left outline-none transition-colors hover:bg-ink/4 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand",
          active && "bg-ink/8 hover:bg-ink/8",
          selected && "ring-2 ring-inset ring-brand",
        )}
      >
        <RowThumb doc={doc} secret={secret} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline gap-2">
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink",
                secret && "select-none blur-[4px]",
              )}
            >
              {title}
            </span>
            <span className="flex-none text-[12px] text-ink-3 tabular-nums">
              {relativeShort(doc.updatedAt)}
            </span>
          </span>
          <span className="flex h-5 items-center gap-1.5">
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[12.5px] text-ink-3",
                secret && "select-none blur-[4px]",
              )}
            >
              {excerpt || "No more text"}
            </span>
            <RowBadges doc={doc} />
          </span>
        </span>
      </button>
    </NoteContextMenu>
  );
}

function RowThumb({ doc, secret }: { doc: DocItem; secret: boolean }) {
  const className =
    "grid size-9 flex-none place-items-center overflow-hidden rounded-[9px] bg-surface-hi text-ink-3";
  if (secret) {
    return (
      <span className={className}>
        <IconLock size={16} />
      </span>
    );
  }
  if (!doc.cover) {
    return (
      <span className={className}>
        <AllNotesIcon className="size-4" />
      </span>
    );
  }
  return (
    <img
      src={assetUrl(doc.cover.thumbPath)}
      alt=""
      loading="lazy"
      draggable={false}
      className={cn(className, "object-cover")}
      style={{ objectPosition: `50% ${doc.cover.position}%` }}
    />
  );
}

function RowBadges({ doc }: { doc: DocItem }) {
  const { total, done } = doc.todoSummary;
  const childCount = doc.childCount ?? 0;
  return (
    <>
      {doc.folder && (
        <span className="flex h-5 max-w-24 flex-none items-center gap-1 rounded-[6px] bg-ink/6 px-1.5 text-[11px] font-medium text-ink-2">
          <FolderIcon className="size-3 flex-none" />
          <span className="truncate">{doc.folder.name}</span>
        </span>
      )}
      {childCount > 0 && (
        <span
          title={`${childCount} sub-note${childCount > 1 ? "s" : ""}`}
          className="flex flex-none items-center gap-0.5 text-[11px] text-ink-3 tabular-nums"
        >
          <IconStack2 size={13} />
          {childCount}
        </span>
      )}
      <TodoProgress done={done} total={total} className="flex-none" />
    </>
  );
}

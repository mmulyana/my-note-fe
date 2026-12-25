import { useEffect, useMemo, useRef, type ComponentType,
  type CSSProperties, type ReactNode } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { IconFolderOff, IconLock, IconSearch, IconStack2, IconX } from "@tabler/icons-react";
import { AccountMenu } from "@/components/common/account-menu";
import { HomeViewControls } from "@/components/common/home-view-controls";
import { AllNotesIcon, FolderIcon, TodoIcon } from "@/components/icons";
import { useDocumentActions } from "@/hooks/use-document-actions";
import type { DocItem } from "@/lib/types";
import { assetUrl } from "@/lib/urls";
import { cn, relativeShort } from "@/lib/utils";
import { editingIdAtom, noteSwitchingAtom } from "@/store/document";
import {
  NOTE_DRAG_TYPE,
  noteFilterAtom,
  selectedNoteIdsAtom,
  type NoteFilter,
} from "@/store/home-view";
import { searchQueryAtom } from "@/store/search";
import { NoteContextMenu } from "./note-context-menu";
import { NotePane } from "./note-pane";

interface NotesSplitProps {
  docs: DocItem[];
  hasMore: boolean;
  empty: ReactNode;
  sentinel: ReactNode;
}

export function NotesSplit({ docs, hasMore, empty, sentinel }: NotesSplitProps) {
  const setQuery = useSetAtom(searchQueryAtom);
  const setFilter = useSetAtom(noteFilterAtom);
  // note: pencarian dan filter hanya ada di mode ini, jadi nilai yang tertinggal tidak bisa dihapus dari mode lain
  useEffect(
    () => () => {
      setQuery("");
      setFilter("all");
    },
    [setQuery, setFilter],
  );

  const pinned = docs.filter((doc) => doc.pinned);
  const others = docs.filter((doc) => !doc.pinned);

  return (
    <div data-notes-split className="absolute inset-2 flex gap-2">
      <div className={cn(cardClass, "w-88 flex-none flex-col xl:w-96")}>
        <div className="relative z-10 flex flex-none items-center justify-between px-4 pt-3 [&_svg]:opacity-75">
          <h1 className="text-[17px] font-semibold text-ink">Notes</h1>
          <div className="flex items-center gap-1">
            <HomeViewControls />
            <AccountMenu />
          </div>
        </div>
        <div className="flex flex-none flex-col gap-2.5 px-4 pt-3.5 pb-2">
          <SplitSearch />
          <FilterTabs />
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
      <div className={cn(cardClass, "min-w-0 flex-1 overflow-hidden")}>
        <NotePane />
      </div>
    </div>
  );
}

const cardClass = "flex rounded-[16px] border border-line bg-surface";

const isMac = /mac/i.test(navigator.platform);

function SplitSearch() {
  const [query, setQuery] = useAtom(searchQueryAtom);
  const ref = useRef<HTMLInputElement>(null);

  // note: fase capture supaya Ctrl+K mengisi kolom ini, bukan membuka dialog pencarian milik sidebar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      ref.current?.focus();
      ref.current?.select();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <div className="flex h-9 items-center gap-2 rounded-[10px] bg-bg-2 pl-3 pr-1 focus-within:ring-1 focus-within:ring-line-2">
      <IconSearch size={16} className="flex-none text-ink-3" />
      <input
        ref={ref}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          if (query) setQuery("");
          else e.currentTarget.blur();
        }}
        placeholder="Search"
        aria-label="Search notes"
        className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-3"
      />
      {query ? (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear search"
          className="grid size-7 flex-none cursor-pointer place-items-center rounded-[7px] text-ink-3 transition-colors hover:bg-surface-hi hover:text-ink"
        >
          <IconX size={15} />
        </button>
      ) : (
        <kbd className="flex h-7 flex-none items-center rounded-[7px] bg-surface-hi px-2 font-sans text-[11.5px] text-ink-3">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      )}
    </div>
  );
}

const FILTERS: { value: NoteFilter; label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { value: "all", label: "All notes", Icon: AllNotesIcon },
  { value: "tasks", label: "With tasks", Icon: TodoIcon },
  { value: "foldered", label: "In folders", Icon: FolderIcon },
  { value: "loose", label: "No folder", Icon: IconFolderOff },
];

function FilterTabs() {
  const [filter, setFilter] = useAtom(noteFilterAtom);

  return (
    <div className="flex gap-2">
      {FILTERS.map(({ value, label, Icon }) => {
        const active = filter === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={cn(
              "flex h-8 min-w-9 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-[9px] text-[13px] font-medium whitespace-nowrap outline-none transition-[flex-grow,background-color,color] duration-200 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
              active
                ? "grow bg-brand text-white"
                : "grow-0 bg-surface-hi text-ink-2 hover:bg-line-2 hover:text-ink",
            )}
          >
            <Icon className="size-4 flex-none" />
            {active && label}
          </button>
        );
      })}
    </div>
  );
}

function Section({ title, count, docs }: { title: string; count: string; docs: DocItem[] }) {
  if (docs.length === 0) return null;
  return (
    <section className="pt-4">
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
          "flex w-full cursor-pointer items-center gap-3 rounded-[10px] p-2 text-left outline-none transition-colors hover:bg-ink/4 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand",
          active && "bg-ink/8 hover:bg-ink/8",
          selected && "ring-2 ring-inset ring-brand",
        )}
      >
        <RowThumb doc={doc} secret={secret} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline gap-2">
            <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
              <span
                className={cn(
                  "truncate text-[13.5px] font-medium text-ink",
                  secret && "select-none blur-[4px]",
                )}
              >
                {title}
              </span>
              {total > 0 && (
                <span
                  title={`${done} of ${total} tasks done`}
                  className="flex-none text-[12.5px] text-ink-3 tabular-nums"
                >
                  [{done}/{total}]
                </span>
              )}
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
            <RowBadges doc={doc} secret={secret} />
          </span>
        </span>
      </button>
    </NoteContextMenu>
  );
}

function RowThumb({ doc, secret }: { doc: DocItem; secret: boolean }) {
  const className =
    "grid size-9 flex-none place-items-center overflow-hidden rounded-full bg-surface-hi text-ink-3";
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

const BADGE_COLORS = ["#f59e0b", "#8b5cf6", "#22c55e", "#3b82f6", "#ec4899", "#14b8a6"];
const MAX_BADGES = 2;

function badgeColor(name: string): string {
  let hash = 0;
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return BADGE_COLORS[hash % BADGE_COLORS.length];
}

function RowBadges({ doc, secret }: { doc: DocItem; secret: boolean }) {
  const childCount = doc.childCount ?? 0;
  const names = secret
    ? []
    : [...(doc.folder ? [doc.folder.name] : []), ...doc.labels.map(({ name }) => name)];
  const hidden = names.length - MAX_BADGES;
  const badge = "h-5 flex-none items-center rounded-[6px] px-1.5 text-[11.5px] font-medium";

  return (
    <>
      {childCount > 0 && (
        <span
          title={`${childCount} sub-note${childCount > 1 ? "s" : ""}`}
          className="flex flex-none items-center gap-0.5 text-[11px] text-ink-3 tabular-nums"
        >
          <IconStack2 size={13} />
          {childCount}
        </span>
      )}
      {names.slice(0, MAX_BADGES).map((name, i) => (
        <span
          key={`${i}-${name}`}
          className={cn(
            badge,
            "inline-block max-w-20 truncate bg-[color-mix(in_oklab,var(--tint)_22%,transparent)] leading-5 text-[color-mix(in_oklab,var(--tint)_45%,var(--ink))]",
          )}
          style={{ "--tint": badgeColor(name) } as CSSProperties}
        >
          {name}
        </span>
      ))}
      {hidden > 0 && (
        <span
          title={names.slice(MAX_BADGES).join(", ")}
          className={cn(badge, "flex bg-surface-hi text-ink-3 tabular-nums")}
        >
          +{hidden}
        </span>
      )}
    </>
  );
}

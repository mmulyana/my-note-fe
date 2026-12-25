import { useMemo, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Link, useLocation, useNavigate, useParams, useViewTransitionState } from "react-router-dom";
import { useAtomValue } from "jotai";
import {
  IconArrowLeft,
  IconDots,
  IconFileText,
  IconPencil,
  IconPhoto,
} from "@tabler/icons-react";
import { CollectionNameDialog } from "@/components/collections/collection-name-dialog";
import { ConfirmDeleteDialog } from "@/components/collections/confirm-delete-dialog";
import { DropPasteZone } from "@/components/collections/drop-paste-zone";
import { ImageViewer } from "@/components/collections/image-viewer";
import { ItemCard } from "@/components/collections/item-card";
import { MoveItemDialog } from "@/components/collections/move-item-dialog";
import { InfiniteSentinel } from "@/components/common/infinite-sentinel";
import { TrashIcon } from "@/components/icons";
import { roundGlassClass } from "@/components/common/todo-filter-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  UNSORTED,
  type CollectionSource,
  useCollectionActions,
  useCollectionItems,
  useCollections,
} from "@/hooks/use-collections";
import { useColumnCount } from "@/hooks/use-column-count";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { useMainScroll } from "@/hooks/use-main-scroll";
import { itemRatio } from "@/lib/collection";
import type { CollectionItem, CollectionItemType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { topbarActionsSlotAtom, topbarTitleSlotAtom } from "@/store/topbar";

const FILTERS: { value: CollectionItemType | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "image", label: "Images" },
  { value: "link", label: "Links" },
];

const STACK_SIZE = 3;
const LINK_FOOTER_HEIGHT = 0.3;

export default function CollectionPage({ kind = "collection" }: { kind?: CollectionSource["kind"] }) {
  const { id = UNSORTED } = useParams<{ id: string }>();
  // note: key me-reset filter dan dialog saat pindah koleksi lewat sidebar, karena route yang sama tidak di-mount ulang
  return <CollectionView key={`${kind}:${id}`} kind={kind} id={id} />;
}

function CollectionView({ kind, id }: CollectionSource) {
  const navigate = useNavigate();
  const titleSlot = useAtomValue(topbarTitleSlotAtom);
  const actionsSlot = useAtomValue(topbarActionsSlotAtom);
  const { collections, notes, isLoading, isError } = useCollections();
  const { rename, remove, removeItem } = useCollectionActions();
  const [type, setType] = useState<CollectionItemType | null>(null);
  const { query, items } = useCollectionItems({ kind, id }, type);
  const { openNote } = useDocumentActions();

  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [morphId, setMorphId] = useState<string | null>(null);
  const [moving, setMoving] = useState<CollectionItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<CollectionItem | null>(null);

  useMainScroll();
  const navigating = useViewTransitionState(useLocation().pathname);
  const stackIds = new Set(navigating ? items.slice(0, STACK_SIZE).map((item) => item.id) : []);

  const changeViewing = (next: string | null) => {
    if ((viewing && next) || !document.startViewTransition) {
      setViewing(next);
      return;
    }
    // note: kartu harus sudah bernama sebelum snapshot lama diambil, jadi render ini tidak boleh digabung dengan yang di dalam callback
    flushSync(() => setMorphId(next ?? viewing));
    document
      .startViewTransition(() => flushSync(() => setViewing(next)))
      .finished.finally(() => setMorphId(null));
  };

  const isNote = kind === "note";
  const isUnsorted = !isNote && id === UNSORTED;
  const note = isNote ? notes.find((n) => n.id === id) : undefined;
  const collection = isNote ? undefined : collections.find((c) => c.id === id);
  const name = isUnsorted
    ? "Unsorted"
    : note
      ? note.title.trim() || "Untitled"
      : (collection?.name ?? "");
  const missing = !isUnsorted && !collection && !note && !isLoading && !isError;

  const columnCount = useColumnCount();
  const columns = useMemo(() => {
    const buckets = Array.from({ length: columnCount }, () => ({
      height: 0,
      items: [] as CollectionItem[],
    }));
    for (const item of items) {
      const shortest = buckets.reduce((a, b) => (b.height < a.height ? b : a));
      shortest.items.push(item);
      shortest.height += 1 / itemRatio(item) + (item.type === "link" ? LINK_FOOTER_HEIGHT : 0);
    }
    return buckets;
  }, [items, columnCount]);

  return (
    <>
      {titleSlot &&
        createPortal(
          <>
            <Link
              to="/collections"
              viewTransition
              aria-label="Back to collections"
              className={roundGlassClass}
            >
              <IconArrowLeft size={18} className="max-md:size-5" />
            </Link>
            <h1 className="ml-1 min-w-0 truncate text-[17px] font-semibold text-ink">{name}</h1>
          </>,
          titleSlot,
        )}

      {actionsSlot &&
        !missing &&
        createPortal(
          <div className="mr-1 flex items-center gap-1">
            {isNote && (
              <button
                type="button"
                onClick={() => openNote(id)}
                className="glass inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink-2 outline-none transition-colors hover:text-ink focus-visible:text-ink max-md:h-[42px] max-md:px-4 max-md:text-sm"
              >
                <IconFileText size={16} />
                Open note
              </button>
            )}
            {collection && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(roundGlassClass, "data-[state=open]:text-ink")}
                  aria-label="Collection options"
                >
                  <IconDots size={18} className="max-md:size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-44 bg-surface border-line-2 rounded-md shadow-card-lg py-1 px-0"
                >
                  <DropdownMenuItem
                    className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
                    onClick={() => setRenaming(true)}
                  >
                    <IconPencil size={14} />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer"
                    onClick={() => setDeleting(true)}
                  >
                    <TrashIcon className="size-3.5" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>,
          actionsSlot,
        )}

      {(items.length > 0 || type) && (
        <div
          role="group"
          aria-label="Filter items"
          className="glass mt-1 mb-3 flex w-fit gap-0.5 rounded-full p-1 max-md:w-full"
        >
          {FILTERS.map((filter) => (
            <button
              key={filter.label}
              type="button"
              aria-pressed={type === filter.value}
              onClick={() => setType(filter.value)}
              className={cn(
                "h-7 cursor-pointer rounded-full px-4 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ink/40 max-md:h-9 max-md:flex-1 max-md:text-sm",
                type === filter.value
                  ? "bg-ink/10 text-ink"
                  : "text-ink/55 hover:text-ink",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      )}

      {items.length > 0 ? (
        <>
          <div
            className="grid items-start gap-2.5 pb-4"
            style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
          >
            {columns.map((column, i) => (
              <div key={i} className="flex flex-col gap-2.5">
                {column.items.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    morph={
                      stackIds.has(item.id) || (morphId === item.id && viewing !== item.id)
                    }
                    onOpen={() => changeViewing(item.id)}
                    actions={
                      isNote
                        ? undefined
                        : {
                            onMove: () => setMoving(item),
                            onDelete: () => setDeletingItem(item),
                          }
                    }
                  />
                ))}
              </div>
            ))}
          </div>
          <InfiniteSentinel
            hasNextPage={query.hasNextPage}
            isFetching={query.isFetchingNextPage}
            onLoadMore={() => query.fetchNextPage()}
          />
        </>
      ) : query.isLoading ? null : (
        <div className="flex flex-col items-center gap-2 px-5 py-22.5 text-center text-ink-3">
          <div className="mb-1.5 grid h-19.5 w-19.5 place-items-center rounded-full border border-line bg-surface-2">
            <IconPhoto size={30} />
          </div>
          <div className="text-[17px] font-semibold text-ink-2">
            {missing
              ? "Collection not found"
              : query.isError
                ? "Could not load items"
                : type === "image"
                  ? "No images"
                  : type === "link"
                    ? "No links"
                    : "Nothing here yet"}
          </div>
          {!missing && (
            <div className="max-w-75 text-sm">
              {query.isError
                ? "Check your connection and reload the page."
                : isNote
                  ? "Add images or link cards in the note and they show up here."
                  : "Paste a link, or drop images on this page."}
            </div>
          )}
        </div>
      )}

      {!missing && !isNote && <DropPasteZone target={id} />}
      <ImageViewer
        images={items.filter((item) => item.type === "image")}
        openId={viewing}
        onOpenIdChange={changeViewing}
      />
      <MoveItemDialog item={moving} onClose={() => setMoving(null)} />
      <CollectionNameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title="Rename collection"
        submitLabel="Save"
        defaultName={name}
        onSubmit={(next) => rename(id, next)}
      />
      <ConfirmDeleteDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete collection?"
        description={`"${name}" will be deleted. Items inside it are kept and move to Unsorted.`}
        onConfirm={async () => {
          await remove(id);
          navigate("/collections");
        }}
      />
      <ConfirmDeleteDialog
        open={deletingItem !== null}
        onOpenChange={(open) => !open && setDeletingItem(null)}
        title={deletingItem?.type === "link" ? "Delete link?" : "Delete image?"}
        description="This cannot be undone."
        onConfirm={async () => {
          if (deletingItem) await removeItem(deletingItem.id);
        }}
      />
    </>
  );
}

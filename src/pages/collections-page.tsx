import { CollectionStack } from "@/components/collections/collection-stack";
import { DropPasteZone } from "@/components/collections/drop-paste-zone";
import { CollectionsIcon } from "@/components/icons";
import { UNSORTED, useCollections } from "@/hooks/use-collections";
import { useMainScroll } from "@/hooks/use-main-scroll";

const GRID =
  "grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] md:gap-x-7";

export default function CollectionsPage() {
  useMainScroll("collections");
  const { collections, unsorted, notes, isLoading, isError } = useCollections();
  const hasOwn = collections.length > 0 || unsorted.count > 0;

  return (
    <>
      {hasOwn || notes.length > 0 ? (
        <div className="flex flex-col gap-6 pt-2 pb-6">
          {hasOwn && (
            <div className={GRID}>
              {unsorted.count > 0 && (
                <CollectionStack
                  to={`/collections/${UNSORTED}`}
                  name="Unsorted"
                  count={unsorted.count}
                  previews={unsorted.previews}
                />
              )}
              {collections.map((c) => (
                <CollectionStack
                  key={c.id}
                  to={`/collections/${c.id}`}
                  name={c.name}
                  count={c.count}
                  previews={c.previews}
                />
              ))}
            </div>
          )}
          {notes.length > 0 && (
            <section>
              <h2 className="mb-3 px-1 text-base font-medium text-ink-2">From notes</h2>
              <div className={GRID}>
                {notes.map((note) => (
                  <CollectionStack
                    key={note.id}
                    to={`/collections/note/${note.id}`}
                    name={note.title.trim() || "Untitled"}
                    count={note.count}
                    previews={note.previews}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : isLoading ? null : (
        <div className="flex flex-col items-center gap-2 px-5 py-22.5 text-center text-ink-3">
          <div className="mb-1.5 grid h-19.5 w-19.5 place-items-center rounded-full border border-line bg-surface-2">
            <CollectionsIcon className="size-7" />
          </div>
          <div className="text-[17px] font-semibold text-ink-2">
            {isError ? "Could not load collections" : "No collections yet"}
          </div>
          <div className="max-w-75 text-sm">
            {isError
              ? "Check your connection and reload the page."
              : "Notes with images or link cards show up here. You can also create a collection, or paste an image or link."}
          </div>
        </div>
      )}

      <DropPasteZone target={UNSORTED} />
    </>
  );
}

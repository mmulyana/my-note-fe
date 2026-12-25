import { useAtomValue } from "jotai";
import { NotesBoard } from "@/components/editor/notes-board";
import { homeViewAtom } from "@/store/home-view";
import { InfiniteSentinel } from "@/components/common/infinite-sentinel";
import { IconFileText } from "@tabler/icons-react";
import { useInfiniteApi } from "@/hooks/use-infinite-api";
import { useLabelFilter } from "@/hooks/use-label-filter";
import type { DocItem, Notes } from "@/lib/types";
import { toDocItem } from "@/lib/utils";
import { urls } from "@/lib/urls";

const noopReorder = async () => {};

export default function PinnedPage() {
  const view = useAtomValue(homeViewAtom);
  const { labelId } = useLabelFilter();
  const {
    items: notes,
    hasNextPage,
    isFetching,
    isPending,
    fetchNextPage,
  } = useInfiniteApi<Notes>({
    url: urls.Notes,
    params: { pinned: true, labelId, archived: false },
    queryKey: ["notes", { pinned: true, labelId }],
  });

  const docs: DocItem[] = notes.map(toDocItem);

  return (
    <>
      {docs.length > 0 ? (
        <>
          <div className="pr-[7px] max-md:pt-2">
            <NotesBoard
              docs={docs}
              view={view}
              arranging={false}
              onReorder={noopReorder}
            />
          </div>
          <InfiniteSentinel
            hasNextPage={hasNextPage}
            isFetching={isFetching}
            onLoadMore={fetchNextPage}
          />
        </>
      ) : isPending ? null : (
        <div className="flex flex-col items-center gap-2 py-22.5 text-center text-ink-2">
          <div className="grid place-items-center w-19.5 h-19.5 rounded-full bg-surface-2 border border-line mb-1.5">
            <IconFileText size={30} />
          </div>
          <div className="text-[17px] font-semibold text-ink-2">
            No documents
          </div>
          {labelId && (
            <div className="text-sm max-w-75">No notes with this label.</div>
          )}
        </div>
      )}
    </>
  );
}

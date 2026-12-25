import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { useAtomValue } from "jotai";
import { NotesBoard } from "@/components/editor/notes-board";
import { homeViewAtom } from "@/store/home-view";
import { IconFileText } from "@tabler/icons-react";
import { InfiniteSentinel } from "@/components/common/infinite-sentinel";
import { useApi } from "@/hooks/use-api";
import { useInfiniteApi } from "@/hooks/use-infinite-api";
import type { DocItem, IApi, Notes } from "@/lib/types";
import { toDocItem } from "@/lib/utils";
import { urls } from "@/lib/urls";

const noopReorder = async () => {};

export default function LabelPage() {
  const view = useAtomValue(homeViewAtom);
  const { name: labelName } = useParams<{ name: string }>();

  const { data: labelsData } = useApi<IApi<{ id: string; name: string }[]>>({
    url: urls.Labels,
    queryKey: ["labels"],
  });

  const labelId = useMemo(() => {
    if (!labelName) return undefined;
    const match = (labelsData?.data ?? []).find((c) => c.name === labelName);
    return match?.id;
  }, [labelName, labelsData]);

  const {
    items: notes,
    hasNextPage,
    isFetching,
    fetchNextPage,
  } = useInfiniteApi<Notes>({
    url: urls.Notes,
    params: { labelId },
    queryKey: ["notes", { labelId }],
    enabled: !!labelId,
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
      ) : (
        <div className="flex flex-col items-center gap-2 py-22.5 text-center text-ink-3">
          <div className="grid place-items-center w-19.5 h-19.5 rounded-full bg-surface-2 border border-line mb-1.5">
            <IconFileText size={30} />
          </div>
          <div className="text-[17px] font-semibold text-ink-2">
            No documents
          </div>
          <div className="text-sm max-w-75">
            No notes in label "{labelName}" yet.
          </div>
        </div>
      )}
    </>
  );
}

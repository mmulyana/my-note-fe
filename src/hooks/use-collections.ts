import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { request } from "@/lib/api-client";
import type {
  Collection,
  CollectionItem,
  CollectionItemType,
  CollectionList,
  IApi,
  IApiPaged,
} from "@/lib/types";
import { buildQuery } from "@/lib/utils";
import { urls } from "@/lib/urls";

export const UNSORTED = "unsorted";

// note: di bawah "notes" supaya setiap simpan note ikut menyegarkan koleksi yang dibaca dari isi note
export const COLLECTIONS_KEY = ["notes", "collections"];

export type CollectionSource = { kind: "collection" | "note"; id: string };

const PAGE_SIZE = 40;
const EMPTY: CollectionList = { collections: [], unsorted: { count: 0, previews: [] }, notes: [] };

export function useCollections(enabled = true) {
  const { data, isLoading, isError } = useApi<IApi<CollectionList>>({
    url: urls.Collections,
    queryKey: [...COLLECTIONS_KEY, "list"],
    enabled,
  });
  return { ...(data?.data ?? EMPTY), isLoading, isError };
}

export function useCollectionItems({ kind, id }: CollectionSource, type: CollectionItemType | null) {
  const { collections, unsorted, notes } = useCollections();
  const source =
    kind === "note"
      ? notes.find((n) => n.id === id)
      : id === UNSORTED
        ? unsorted
        : collections.find((c) => c.id === id);

  const query = useInfiniteQuery({
    queryKey: [...COLLECTIONS_KEY, "items", kind, id, type],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      request<IApiPaged<CollectionItem[]>>(
        buildQuery(urls.CollectionItems, {
          ...(kind === "note" ? { noteId: id } : { collectionId: id === UNSORTED ? "none" : id }),
          type,
          page: pageParam,
          limit: PAGE_SIZE,
        }),
      ),
    getNextPageParam: (last) =>
      last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    // note: halaman harus langsung punya kartu yang sama dengan tumpukannya, kalau menunggu data view transition tidak punya tujuan
    placeholderData:
      type === null && source && source.previews.length > 0
        ? {
            pages: [
              {
                message: "",
                data: source.previews,
                meta: { page: 1, limit: PAGE_SIZE, total: source.count, totalPages: 1 },
              },
            ],
            pageParams: [1],
          }
        : undefined,
  });
  return { query, items: query.data?.pages.flatMap((page) => page.data) ?? [] };
}

export function useCollectionActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: COLLECTIONS_KEY });

  return {
    create: async (name: string) => {
      const res = await request<IApi<Collection>>(urls.Collections, {
        method: "POST",
        body: { name },
      });
      await refresh();
      return res.data;
    },
    rename: async (id: string, name: string) => {
      await request(urls.Collection(id), { method: "PATCH", body: { name } });
      await refresh();
    },
    remove: async (id: string) => {
      await request(urls.Collection(id), { method: "DELETE" });
      await refresh();
    },
    moveItem: async (itemId: string, collectionId: string | null) => {
      await request(urls.CollectionItem(itemId), {
        method: "PATCH",
        body: { collectionId },
      });
      await refresh();
    },
    removeItem: async (itemId: string) => {
      await request(urls.CollectionItem(itemId), { method: "DELETE" });
      await refresh();
    },
  };
}

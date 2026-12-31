import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/react-query";
import type { Folder, IApi, NoteDetail, NoteFlags, Notes } from "@/lib/types";
import { PAGE_SIZE } from "@/lib/constants";

type Page = IApi<Notes[]>;
type ListData = Page | InfiniteData<Page>;

interface ListFilter {
  search?: string;
  labelId?: string;
  folderId?: string;
  pinned?: boolean;
  archived?: boolean;
}

function listFilter([, scope, params]: QueryKey): ListFilter | null {
  if (scope === undefined) return { pinned: false, archived: false };
  if (scope === "pinned") {
    return { ...(params as ListFilter | undefined), pinned: true, archived: false };
  }
  if (typeof scope !== "object" || scope === null) return null;
  const filter = scope as ListFilter;
  if ("search" in filter) return { ...filter, pinned: false, archived: false };
  // note: the label page is the only list that also shows archived notes
  if (filter.folderId || filter.pinned) return { archived: false, ...filter };
  return filter;
}

function belongsTo(filter: ListFilter, note: Notes, isolatedFolders: Set<string>) {
  if (note.parentId) return false;
  if (filter.folderId ? note.folder?.id !== filter.folderId : isolatedFolders.has(note.folder?.id ?? "")) {
    return false;
  }
  if (filter.labelId && !note.labels.some((l) => l.id === filter.labelId)) return false;
  if (filter.pinned !== undefined && Boolean(note.pinned) !== filter.pinned) return false;
  return filter.archived === undefined || Boolean(note.archived) === filter.archived;
}

const pagesOf = (data: ListData): Page[] => ("pages" in data ? data.pages : [data]);

function mapPages(data: ListData, fn: (notes: Notes[], page: number) => Notes[]): ListData {
  if (!("pages" in data)) return { ...data, data: fn(data.data, 0) };
  return { ...data, pages: data.pages.map((page, i) => ({ ...page, data: fn(page.data, i) })) };
}

function noteLists(queryClient: QueryClient) {
  return queryClient
    .getQueryCache()
    .findAll({ queryKey: ["notes"] })
    .flatMap((query) => {
      const filter = listFilter(query.queryKey);
      return filter ? [{ query, filter, data: query.state.data as ListData | undefined }] : [];
    });
}

function findCached(queryClient: QueryClient, id: string): Notes | undefined {
  for (const { data } of noteLists(queryClient)) {
    if (!data) continue;
    for (const page of pagesOf(data)) {
      const found = page.data.find((n) => n.id === id);
      if (found) return found;
    }
  }
  return undefined;
}

function updateLists(
  queryClient: QueryClient,
  id: string,
  next: Notes | null,
  { isNew = false, parentId }: { isNew?: boolean; parentId?: string | null } = {},
) {
  const folders = queryClient.getQueryData<IApi<Folder[]>>(["folders"])?.data ?? [];
  const isolated = new Set(folders.filter((f) => f.isolated).map((f) => f.id));
  const childDelta = isNew ? 1 : next ? 0 : -1;

  for (const { query, filter, data } of noteLists(queryClient)) {
    // note: a list still loading was read before this change, and setQueryData would clear an existing stale mark
    let refetch = query.state.fetchStatus === "fetching" || query.state.isInvalidated;

    if (data) {
      const pages = pagesOf(data);
      const present = pages.some((page) => page.data.some((n) => n.id === id));
      const belongs = next !== null && belongsTo(filter, next, isolated);
      const prepend = belongs && !present && isNew && !filter.search;

      if (belongs && !present && !prepend) refetch = true;
      if (filter.search && next) refetch = true;
      // note: a full last page that loses an item looks like the end of the list, which would stop infinite scroll
      if (present && !belongs && pages[pages.length - 1].data.length >= PAGE_SIZE) refetch = true;

      const updated = mapPages(data, (notes, page) => {
        const rows = notes.flatMap((n) => {
          if (n.id === id) return belongs ? [{ ...n, ...next }] : [];
          if (parentId && childDelta && n.id === parentId) {
            return [{ ...n, childCount: Math.max(0, (n.childCount ?? 0) + childDelta) }];
          }
          return [n];
        });
        return prepend && page === 0 ? [next, ...rows] : rows;
      });
      queryClient.setQueryData(query.queryKey, updated, { updatedAt: query.state.dataUpdatedAt });
    }

    if (refetch) void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true });
  }
}

function refreshTodos(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["notes", "todos"] });
  void queryClient.invalidateQueries({ queryKey: ["notes", "todo-tags"] });
}

const labelKey = (note: Notes) => note.labels.map((l) => l.id).sort().join();

export function cacheNote(
  queryClient: QueryClient,
  next: Notes,
  { isNew = false, todosChanged = false }: { isNew?: boolean; todosChanged?: boolean } = {},
) {
  const prev = findCached(queryClient, next.id);
  updateLists(queryClient, next.id, next, { isNew, parentId: next.parentId });

  const labelsChanged = !prev || labelKey(prev) !== labelKey(next);
  const moved =
    !prev ||
    Boolean(prev.archived) !== Boolean(next.archived) ||
    Boolean(prev.secret) !== Boolean(next.secret) ||
    prev.folder?.id !== next.folder?.id;

  if (labelsChanged) void queryClient.invalidateQueries({ queryKey: ["labels"] });
  if (labelsChanged || moved || todosChanged) {
    void queryClient.invalidateQueries({ queryKey: ["notes", "counts"] });
  }
  if (moved || todosChanged || prev?.title !== next.title) refreshTodos(queryClient);
}

export function cacheSavedNote(
  queryClient: QueryClient,
  detail: NoteDetail,
  preview: string,
  opts: { isNew: boolean; todosChanged: boolean },
) {
  const todos = detail.todos as { checked: boolean }[];
  cacheNote(
    queryClient,
    {
      id: detail.id,
      parentId: detail.parentId ?? null,
      childCount: detail.children?.length ?? 0,
      title: detail.title,
      preview,
      cover: detail.cover,
      coverStyle: detail.coverStyle,
      todoSummary: { total: todos.length, done: todos.filter((t) => t.checked).length },
      labels: detail.labels.map(({ id, name }) => ({ id, name })),
      updatedAt: detail.updatedAt,
      folder: detail.folder ?? null,
      pinned: detail.pinned,
      secret: detail.secret,
      archived: detail.archived,
    },
    opts,
  );
}

export function cacheNoteFlags(queryClient: QueryClient, id: string, flags: NoteFlags) {
  const prev = findCached(queryClient, id);
  if (prev) cacheNote(queryClient, { ...prev, ...flags });
  else void queryClient.invalidateQueries({ queryKey: ["notes"] });
}

export function cacheDeletedNote(queryClient: QueryClient, id: string, parentId?: string | null) {
  const prev = findCached(queryClient, id);
  updateLists(queryClient, id, null, { parentId });
  void queryClient.invalidateQueries({ queryKey: ["labels"] });
  if (prev?.childCount) {
    void queryClient.invalidateQueries({ queryKey: ["notes"] });
    return;
  }
  void queryClient.invalidateQueries({ queryKey: ["notes", "counts"] });
  refreshTodos(queryClient);
}

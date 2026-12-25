import { Fragment, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAtomValue } from "jotai";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { IconChevronDown, IconListCheck, IconLock } from "@tabler/icons-react";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { request } from "@/lib/api-client";
import type { IApiPaged, TodoListItem } from "@/lib/types";
import { buildQuery, cn } from "@/lib/utils";
import { urls } from "@/lib/urls";
import { topbarActionsSlotAtom } from "@/store/topbar";
import {
  DEFAULT_TODO_FILTERS,
  DEFAULT_TODO_SORT,
  activeFilterCount,
  groupLabel,
  todoFilterParams,
  type TodoFilters,
  type TodoGroupBy,
  type TodoSort,
} from "@/lib/todo-filter";
import { TodoFilterSortGroup } from "@/components/common/todo-filter-menu";
import { InfiniteSentinel } from "@/components/common/infinite-sentinel";
import { TodoComposer } from "@/components/editor/todo-composer";
import { TodoProgress } from "@/components/editor/todo-progress";
import { TodoCard } from "@/components/editor/todo-row";

const PAGE_SIZE = 50;

// note: key di bawah "notes" supaya setiap simpan note (yang meng-invalidate "notes") ikut menyegarkan daftar ini
function useTodoPages(params: Record<string, unknown>, enabled = true) {
  const query = useInfiniteQuery({
    queryKey: ["notes", "todos", params],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      request<IApiPaged<TodoListItem[]>>(
        buildQuery(urls.Todos, { ...params, page: pageParam, limit: PAGE_SIZE }),
      ),
    getNextPageParam: (last) =>
      last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    // note: hasil pengelompokan lama tidak punya groupKey yang cocok, jadi hanya dipertahankan kalau pilihan grupnya sama
    placeholderData: (previous, previousQuery) => {
      const before = previousQuery?.queryKey[2] as Record<string, unknown> | undefined;
      return before?.groupBy === params.groupBy ? previous : undefined;
    },
    refetchOnWindowFocus: false,
  });
  return { query, todos: query.data?.pages.flatMap((page) => page.data) ?? [] };
}

function GroupHeading({
  first,
  collapsed,
  onToggle,
  children,
}: {
  first: boolean;
  collapsed: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <h3
      className={cn(
        "flex max-w-full items-center gap-1.5 text-sm font-medium text-ink-2",
        !first && "mt-2",
      )}
    >
      <button
        type="button"
        aria-label={collapsed ? "Expand group" : "Collapse group"}
        aria-expanded={!collapsed}
        onClick={onToggle}
        className="-ml-4 grid size-5 flex-none cursor-pointer place-items-center rounded-md text-ink-3 transition-colors hover:bg-ink/8 hover:text-ink"
      >
        <IconChevronDown
          size={14}
          className={cn("transition-transform", collapsed && "-rotate-90")}
        />
      </button>
      {children}
    </h3>
  );
}

function NoteGroupTitle({
  todo,
  onOpenNote,
}: {
  todo: TodoListItem;
  onOpenNote: (noteId: string) => void;
}) {
  const secret = todo.note?.secret ?? false;
  const title = todo.noteId ? todo.note?.title.trim() || "Untitled" : "No note";
  const total = todo.note?.total ?? 0;
  const done = todo.note?.done ?? 0;
  const noteId = todo.noteId;
  return (
    <>
      {noteId && total > 0 && (
        <TodoProgress done={done} total={total} hideCount size={18} className="mr-1 border-0 p-0" />
      )}
      {secret && <IconLock size={12} className="flex-none" />}
      {noteId ? (
        <button
          type="button"
          onClick={() => onOpenNote(noteId)}
          className={cn(
            "min-w-0 cursor-pointer truncate transition-colors hover:text-ink",
            secret && "select-none blur-[3px]",
          )}
        >
          {title}
        </button>
      ) : (
        <span className="truncate">{title}</span>
      )}
    </>
  );
}

export default function TodosPage({ completed = false }: { completed?: boolean }) {
  const actionsSlot = useAtomValue(topbarActionsSlotAtom);
  const { openNote } = useDocumentActions();
  const queryClient = useQueryClient();
  const [storedFilters, setFilters] = useLocalStorage<TodoFilters>(
    "todos-filters",
    DEFAULT_TODO_FILTERS,
  );
  const filters = { ...DEFAULT_TODO_FILTERS, ...storedFilters };
  const [sort, setSort] = useLocalStorage<TodoSort>(
    "todos-sort",
    DEFAULT_TODO_SORT,
  );

  const [groupBy, setGroupBy] = useLocalStorage<TodoGroupBy>(
    "todos-group-by",
    null,
  );

  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggleGroup = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const params = {
    ...todoFilterParams(filters, sort, groupBy),
    ...(completed && { todoStatus: "done" }),
  };
  const hasFilters = activeFilterCount(filters) > 0;
  const showOverdue = !completed && !hasFilters && !groupBy;
  const main = useTodoPages(showOverdue ? { ...params, excludeOverdue: true } : params);
  const overdue = useTodoPages({ ...params, todoStatus: "overdue" }, showOverdue);
  const todos = main.todos;
  const overdueTodos = showOverdue ? overdue.todos : [];

  const { mutate: toggle } = useMutation({
    mutationFn: ({ id, checked }: { id: string; checked: boolean }) =>
      request(urls.Todo(id), { method: "PATCH", body: { checked } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const renderCards = (items: TodoListItem[]) => {
    if (!groupBy) {
      return items.map((todo) => (
        <TodoCard
          key={todo.id}
          todo={todo}
          onToggle={(id, checked) => toggle({ id, checked })}
          onOpenNote={openNote}
        />
      ));
    }
    const keyOf = (todo: TodoListItem) =>
      `${groupBy}:${(groupBy === "note" ? todo.noteId : todo.groupKey) ?? "none"}`;
    return items.map((todo, i) => {
      const key = keyOf(todo);
      const hidden = collapsed.has(key);
      return (
        // note: todo dengan beberapa tag muncul di beberapa grup, jadi id saja tidak unik
        <Fragment key={groupBy === "tag" ? `${key}/${todo.id}` : todo.id}>
          {(i === 0 || keyOf(items[i - 1]) !== key) && (
            <GroupHeading first={i === 0} collapsed={hidden} onToggle={() => toggleGroup(key)}>
              {groupBy === "note" ? (
                <NoteGroupTitle todo={todo} onOpenNote={openNote} />
              ) : (
                <>
                  <span className="truncate">{groupLabel(groupBy, todo.groupKey ?? "none")}</span>
                  <span className="font-normal text-ink-3 tabular-nums">{todo.groupTotal}</span>
                </>
              )}
            </GroupHeading>
          )}
          {!hidden && (
            <TodoCard
              todo={todo}
              hideNote={groupBy === "note"}
              onToggle={(id, checked) => toggle({ id, checked })}
              onOpenNote={openNote}
            />
          )}
        </Fragment>
      );
    });
  };

  return (
    <>
      {actionsSlot &&
        createPortal(
          <>
            <TodoFilterSortGroup
              filters={filters}
              onFiltersChange={setFilters}
              sort={sort}
              onSortChange={setSort}
              groupBy={groupBy}
              onGroupByChange={setGroupBy}
            />
          </>,
          actionsSlot,
        )}
      {/* note: padding kanan selebar sidebar (var diatur sidebar, 0 di mobile) supaya daftar berada di tengah layar, bukan di tengah area konten */}
      <div className="pr-[calc(var(--app-sidebar-width,16rem)+7px)]">
        {!completed && (
          <div className="mx-auto w-full max-w-3xl pb-2.5 max-md:hidden">
            <TodoComposer />
          </div>
        )}
        {todos.length > 0 || overdueTodos.length > 0 ? (
          <div
            className={cn(
              "mx-auto flex w-full max-w-3xl flex-col gap-1.5 pb-4 max-md:pt-2",
              // note: chevron grup keluar 16px dari tepi kiri daftar; di layar sempit yang tidak punya ruang itu, daftarnya digeser supaya chevron tidak terpotong
              groupBy && "pl-[clamp(0px,calc(16px-(100%-48rem)/2),16px)]",
            )}
          >
            {renderCards(todos)}
            <InfiniteSentinel
              hasNextPage={Boolean(main.query.hasNextPage)}
              isFetching={main.query.isFetchingNextPage}
              onLoadMore={() => main.query.fetchNextPage()}
            />
            {overdueTodos.length > 0 && (
              <>
                <h2 className="mt-3 px-1 text-base font-medium text-ink-2">Overdue</h2>
                {renderCards(overdueTodos)}
                <InfiniteSentinel
                  hasNextPage={Boolean(overdue.query.hasNextPage)}
                  isFetching={overdue.query.isFetchingNextPage}
                  onLoadMore={() => overdue.query.fetchNextPage()}
                />
              </>
            )}
          </div>
        ) : main.query.isLoading ? null : (
          <div className="flex flex-col items-center gap-2 py-22.5 px-5 text-center text-ink-3">
            <div className="grid place-items-center w-19.5 h-19.5 rounded-full bg-surface-2 border border-line mb-1.5">
              <IconListCheck size={30} />
            </div>
            <div className="text-[17px] font-semibold text-ink-2">
              {hasFilters ? "No matching todos" : "No todos yet"}
            </div>
            <div className="text-sm max-w-75">
              {hasFilters
                ? "Try changing or clearing the filters."
                : "Create a todo, or add a checklist to a note."}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

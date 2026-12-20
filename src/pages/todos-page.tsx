import { createPortal } from "react-dom";
import { useAtomValue } from "jotai";
import { useInfiniteQuery, keepPreviousData, useMutation, useQueryClient } from "@tanstack/react-query";
import { IconListCheck } from "@tabler/icons-react";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { request } from "@/lib/api-client";
import type { IApiPaged, TodoListItem } from "@/lib/types";
import { buildQuery } from "@/lib/utils";
import { urls } from "@/lib/urls";
import { topbarActionsSlotAtom } from "@/store/topbar";
import {
  DEFAULT_TODO_FILTERS,
  DEFAULT_TODO_SORT,
  activeFilterCount,
  todoFilterParams,
  type TodoFilters,
  type TodoSort,
} from "@/lib/todo-filter";
import { TodoFilterSortGroup } from "@/components/common/todo-filter-menu";
import { InfiniteSentinel } from "@/components/common/infinite-sentinel";
import { TodoComposer } from "@/components/editor/todo-composer";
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
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
  return { query, todos: query.data?.pages.flatMap((page) => page.data) ?? [] };
}

export default function TodosPage({ completed = false }: { completed?: boolean }) {
  const actionsSlot = useAtomValue(topbarActionsSlotAtom);
  const { openNote } = useDocumentActions();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useLocalStorage<TodoFilters>(
    "todos-filters",
    DEFAULT_TODO_FILTERS,
  );
  const [sort, setSort] = useLocalStorage<TodoSort>(
    "todos-sort",
    DEFAULT_TODO_SORT,
  );

  const params = {
    ...todoFilterParams(filters, sort),
    ...(completed && { todoStatus: "done" }),
  };
  const showOverdue = !completed && (filters.status === null || filters.status === "open" || filters.status === "overdue");
  const main = useTodoPages(showOverdue ? { ...params, excludeOverdue: true } : params);
  const overdue = useTodoPages({ ...params, todoStatus: "overdue" }, showOverdue);
  const todos = main.todos;
  const overdueTodos = showOverdue ? overdue.todos : [];
  const hasFilters = activeFilterCount(filters) > 0;

  const { mutate: toggle } = useMutation({
    mutationFn: ({ id, checked }: { id: string; checked: boolean }) =>
      request(urls.Todo(id), { method: "PATCH", body: { checked } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const renderCards = (items: TodoListItem[]) =>
    items.map((todo) => (
      <TodoCard
        key={todo.id}
        todo={todo}
        onToggle={(id, checked) => toggle({ id, checked })}
        onOpenNote={openNote}
      />
    ));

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
            />
          </>,
          actionsSlot,
        )}
      {/* note: padding kanan selebar sidebar (var diatur sidebar, 0 di mobile) supaya daftar berada di tengah layar, bukan di tengah area konten */}
      <div className="pr-[var(--app-sidebar-width,16rem)]">
        {!completed && (
          <div className="mx-auto w-full max-w-3xl pb-2.5 max-md:hidden">
            <TodoComposer />
          </div>
        )}
        {todos.length > 0 || overdueTodos.length > 0 ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5 pb-4 max-md:pt-2">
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

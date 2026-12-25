import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconChevronDown, IconLock } from "@tabler/icons-react";
import { AllNotesIcon, TrashIcon } from "@/components/icons";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { TaskBadges, TaskCheckbox } from "@/components/editor/task-checkbox";
import { TodoSheet } from "@/components/common/todo-sheet";
import { TodoInput, type TodoMeta, type TodoValues } from "@/components/editor/todo-composer";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { TodoProgress } from "@/components/editor/todo-progress";
import { request } from "@/lib/api-client";
import type { IApiPaged, TodoListItem } from "@/lib/types";
import { buildQuery, cn } from "@/lib/utils";
import { urls } from "@/lib/urls";

interface TodoHandlers {
  onToggle: (id: string, checked: boolean) => void;
  onOpenNote: (noteId: string) => void;
}

// note: key di bawah "notes" supaya centang di mana pun (invalidate "notes") ikut menyegarkan anak yang sedang terbuka
function SubTodos({
  parentId,
  count,
  ...handlers
}: TodoHandlers & { parentId: string; count: number }) {
  const { data } = useQuery({
    queryKey: ["notes", "todos", "children", parentId],
    queryFn: () =>
      request<IApiPaged<TodoListItem[]>>(
        buildQuery(urls.Todos, { parentId, limit: 100 }),
      ),
    refetchOnWindowFocus: false,
  });

  // note: placeholder setinggi baris asli supaya tinggi tidak melompat saat data tiba di tengah animasi buka
  if (!data) {
    return (
      <div className="ml-9 pb-1.5">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="h-7.5" />
        ))}
      </div>
    );
  }
  return (
    <div className="ml-7 pb-1.5">
      {data.data.map((todo) => (
        <TodoLine key={todo.id} todo={todo} root={false} {...handlers} />
      ))}
    </div>
  );
}

function changed(before: TodoValues, after: TodoValues) {
  return (
    before.text !== after.text ||
    before.priority !== after.priority ||
    before.deadline !== after.deadline ||
    before.tags.join(",") !== after.tags.join(",")
  );
}

function TodoLine({
  todo,
  root,
  hideNote,
  onToggle,
  onOpenNote,
}: TodoHandlers & { todo: TodoListItem; root: boolean; hideNote?: boolean }) {
  const [open, setOpen] = useState(false);
  // note: anak baru dipasang saat pertama dibuka (lazy fetch) tapi dibiarkan terpasang supaya animasi tutup bisa jalan
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftMeta, setDraftMeta] = useState<TodoMeta | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { mutate: save } = useMutation({
    mutationFn: (values: TodoValues) =>
      request(urls.Todo(todo.id), { method: "PATCH", body: values }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });
  const { mutate: remove } = useMutation({
    mutationFn: () => request(urls.Todo(todo.id), { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });
  const initial: TodoValues = {
    text: todo.text,
    priority: todo.priority,
    deadline: todo.deadline,
    tags: todo.tags ?? [],
  };
  // note: dua frame supaya keadaan 0fr sempat dihitung browser sebelum berubah ke 1fr, kalau tidak transisinya dilewati
  useEffect(() => {
    if (!mounted) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setExpanded(open));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [mounted, open]);

  const secret = todo.note?.secret ?? false;
  const noteTitle = todo.note?.title.trim() || "Untitled";
  const childCount = todo.childCount ?? 0;
  const meta = (editing && draftMeta) || todo;

  return (
    <>
      <ContextMenu>
      <ContextMenuTrigger asChild disabled={secret}>
      <div className={cn("flex items-start gap-2.5 px-2.5", root ? "py-2.5" : "py-1.5")}>
        <div className="flex h-[18px] flex-none items-center">
          <TaskCheckbox
            className="size-[18px]! rounded-[6px]"
            checked={todo.checked}
            onChange={(checked) => !secret && onToggle(todo.id, checked)}
          />
        </div>
        <div className="min-w-0 flex-1">
          {editing && !isMobile ? (
            <TodoInput
              inline
              autoFocus
              submitOnBlur
              initial={initial}
              onMetaChange={setDraftMeta}
              onCancel={() => setEditing(false)}
              onSubmit={(values) => {
                setEditing(false);
                if (changed(initial, values)) save(values);
              }}
            />
          ) : (
            <span
              onClick={() => {
                if (secret) return;
                if (isMobile) setSheetOpen(true);
                else {
                  setDraftMeta(null);
                  setEditing(true);
                }
              }}
              className={cn(
                "block break-words text-[14px] leading-[18px] transition-colors duration-200",
                !secret && "cursor-text",
                secret && "select-none blur-sm",
              )}
            >
              <span className={cn(todo.checked && "text-ink/40")}>
                {todo.text || "Untitled task"}
              </span>
            </span>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 empty:hidden">
            {!secret && (
              <TaskBadges
                priority={meta.priority}
                deadline={meta.deadline}
                tags={meta.tags}
                checked={todo.checked}
              />
            )}
            {root && !hideNote && todo.noteId && (
              <button
                type="button"
                onClick={() => todo.noteId && onOpenNote(todo.noteId)}
                className="flex h-5 min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-[7px] border border-line-2 px-1.5 text-[11px] font-medium text-ink-2 transition-colors hover:border-ink-3 hover:text-ink"
              >
                {secret ? (
                  <IconLock size={12} className="flex-none" />
                ) : (
                  <AllNotesIcon className="size-3 flex-none" />
                )}
                <span className={cn("truncate", secret && "select-none blur-[3px]")}>
                  {noteTitle}
                </span>
              </button>
            )}
            {childCount > 0 && (
              <TodoProgress done={todo.childDone ?? 0} total={childCount} />
            )}
          </div>
        </div>
        {childCount > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? "Hide sub-todos" : "Show sub-todos"}
            onClick={() => {
              setOpen((v) => !v);
              setMounted(true);
            }}
            className="grid size-6 flex-none cursor-pointer place-items-center self-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink-2"
          >
            <IconChevronDown
              size={16}
              className={cn("transition-transform duration-200", open && "rotate-180")}
            />
          </button>
        )}
      </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-40 rounded-md border-line-2 bg-surface px-0 py-1 shadow-card-lg">
        <ContextMenuItem
          variant="destructive"
          className="flex cursor-pointer items-center gap-2.5 rounded-none text-[13px]"
          onSelect={() => remove()}
        >
          <TrashIcon className="size-3.5" />
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
      </ContextMenu>
      <TodoSheet open={sheetOpen} onOpenChange={setSheetOpen} title="Edit todo">
        <TodoInput
          stacked
          menuAbove
          autoFocus
          initial={initial}
          onSubmit={(values) => {
            setSheetOpen(false);
            if (changed(initial, values)) save(values);
          }}
        />
      </TodoSheet>
      {mounted && childCount > 0 && (
        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out",
            expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="min-h-0 overflow-hidden -mt-1" inert={!expanded}>
            <SubTodos
              parentId={todo.id}
              count={childCount}
              onToggle={onToggle}
              onOpenNote={onOpenNote}
            />
          </div>
        </div>
      )}
    </>
  );
}

export function TodoCard(
  props: TodoHandlers & { todo: TodoListItem; hideNote?: boolean },
) {
  return (
    <article className="overflow-hidden rounded-[12px] bg-surface text-ink shadow-[0_1px_3px_rgb(0_0_0/0.06)] transition-shadow duration-200 hover:shadow-[0_2px_8px_rgb(0_0_0/0.1)]">
      <TodoLine {...props} root />
    </article>
  );
}

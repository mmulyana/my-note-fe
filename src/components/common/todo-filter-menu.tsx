import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  IconArrowsSort,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconFilter,
  IconLayoutList,
  IconX,
} from "@tabler/icons-react";
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApi } from "@/hooks/use-api";
import type { Folder, IApi } from "@/lib/types";
import { urls } from "@/lib/urls";
import { cn } from "@/lib/utils";
import type { HomeView } from "@/store/home-view";
import { ViewButtons } from "./view-buttons";
import {
  DEFAULT_TODO_FILTERS,
  DEFAULT_TODO_SORT,
  GROUP_OPTIONS,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  activeFilterCount,
  folderFilterCount,
  type SortOrder,
  type TodoGroupBy,
  type TodoFilters,
  type TodoSort,
  type TodoSortKey,
} from "@/lib/todo-filter";

const ORDER_LABELS: Record<TodoSortKey, Record<SortOrder, string>> = {
  priority: { desc: "High to low", asc: "Low to high" },
  overdue: { desc: "Overdue first", asc: "Overdue last" },
  updated: { desc: "Newest first", asc: "Oldest first" },
};

// note: same md breakpoint as the avatar trigger and useIsMobile(), so every topbar control grows together on touch screens
export const triggerClass =
  "relative inline-flex h-8 w-9 max-md:h-10 max-md:w-11 items-center justify-center text-ink-3 transition-[color,background-color] duration-150 hover:bg-ink/8 hover:text-ink cursor-pointer";

export const roundGlassClass = cn(
  triggerClass,
  "w-[34px] h-[34px] max-md:w-[42px] max-md:h-[42px] flex-none glass rounded-full outline-none focus-visible:bg-ink/8 focus-visible:text-ink",
);

export const triggerActiveClass = "text-ink";

export const markerClass =
  "absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-surface";

export const panelClass =
  "absolute left-1/2 top-full z-40 -translate-x-1/2 mt-1.5 overflow-hidden rounded-[12px] border border-line-2 bg-surface shadow-card-lg";

export function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-surface-2 px-1 text-[11px] font-medium text-ink-2 border border-line">
      {children}
    </span>
  );
}

export function OptionRow({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-ink-2 transition-colors hover:bg-ink/8 hover:text-ink cursor-pointer"
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {checked && <IconCheck size={15} className="flex-none text-brand" />}
    </button>
  );
}

function ClearButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <div className="border-t border-line p-1.5">
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-[8px] px-2.5 py-2 text-left text-[13px] text-ink-3 transition-colors hover:bg-ink/8 hover:text-ink cursor-pointer"
      >
        {label}
      </button>
    </div>
  );
}

function toggle<T>(list: T[], value: T) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

type FilterView = "root" | "folder" | "status" | "priority" | "tags";

export function TodoFilterSortGroup({
  view,
  onViewChange,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  groupBy,
  onGroupByChange,
}: {
  view?: HomeView;
  onViewChange?: (view: HomeView) => void;
  filters: TodoFilters;
  onFiltersChange: (filters: TodoFilters) => void;
  sort: TodoSort;
  onSortChange: (sort: TodoSort) => void;
  groupBy?: TodoGroupBy;
  onGroupByChange?: (groupBy: TodoGroupBy) => void;
}) {
  return (
    <ButtonGroup className="glass mr-1 rounded-full">
      {view && onViewChange && (
        <>
          <ViewButtons view={view} onViewChange={onViewChange} />
          <ButtonGroupSeparator className="bg-line-2 data-vertical:h-4 data-vertical:self-center" />
        </>
      )}
      <TodoFilterMenu filters={filters} onChange={onFiltersChange} />
      {onGroupByChange && (
        <>
          <ButtonGroupSeparator className="bg-line-2 data-vertical:h-4 data-vertical:self-center" />
          <TodoGroupMenu value={groupBy ?? null} onChange={onGroupByChange} />
        </>
      )}
      <ButtonGroupSeparator className="bg-line-2 data-vertical:h-4 data-vertical:self-center" />
      <TodoSortMenu sort={sort} onChange={onSortChange} />
    </ButtonGroup>
  );
}

function TodoFilterMenu({
  filters,
  onChange,
}: {
  filters: TodoFilters;
  onChange: (filters: TodoFilters) => void;
}) {
  const { open, setOpen, ref } = usePopover();
  const [view, setView] = useState<FilterView>("root");

  const { data } = useApi<IApi<Folder[]>>({
    url: urls.Folder,
    queryKey: ["folders"],
    enabled: open,
  });
  const folders = (data?.data ?? []).filter((f) => !f.isolated);
  const { data: tagData } = useApi<IApi<{ name: string; count: number }[]>>({
    url: urls.TodoTags,
    queryKey: ["notes", "todo-tags"],
    enabled: open,
  });
  const tagNames = (tagData?.data ?? []).filter((t) => t.count > 0 || filters.tags.includes(t.name)).map((t) => t.name);

  const activeCount = activeFilterCount(filters);
  const folderCount = folderFilterCount(filters);

  const close = () => {
    setOpen(false);
    setView("root");
  };

  const title = {
    root: "Filters",
    folder: "Folder",
    status: "Status",
    priority: "Priority",
    tags: "Tags",
  }[view];

  const rows: { view: FilterView; label: string; count: number }[] = [
    { view: "folder", label: "Folder", count: folderCount },
    { view: "status", label: "Status", count: filters.status ? 1 : 0 },
    { view: "priority", label: "Priority", count: filters.priorities.length },
    { view: "tags", label: "Tags", count: filters.tags.length },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        title="Filter"
        aria-label="Filter"
        onClick={() => (open ? close() : setOpen(true))}
        className={cn(
          triggerClass,
          "rounded-l-full",
          activeCount > 0 && triggerActiveClass,
        )}
      >
        <IconFilter size={18} className="max-md:size-5" />
        {activeCount > 0 && <span className={markerClass} />}
      </button>
      {open && (
        <div className={cn(panelClass, "w-[230px]")}>
          <div className="flex items-center gap-1 border-b border-line px-2 py-2">
            {view !== "root" && (
              <button
                type="button"
                onClick={() => setView("root")}
                aria-label="Back"
                className="grid h-6 w-6 place-items-center rounded-[6px] text-ink-3 hover:bg-ink/8 hover:text-ink cursor-pointer"
              >
                <IconChevronLeft size={16} />
              </button>
            )}
            <span
              className={cn(
                "flex-1 text-[13px] font-medium text-ink",
                view === "root" && "pl-1.5",
              )}
            >
              {title}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="grid h-6 w-6 place-items-center rounded-[6px] text-ink-3 hover:bg-ink/8 hover:text-ink cursor-pointer"
            >
              <IconX size={15} />
            </button>
          </div>

          <div className="max-h-[320px] overflow-y-auto p-1.5">
            {view === "root" &&
              rows.map((row) => (
                <button
                  key={row.view}
                  type="button"
                  onClick={() => setView(row.view)}
                  className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-ink-2 transition-colors hover:bg-ink/8 hover:text-ink cursor-pointer"
                >
                  <span className="flex-1">{row.label}</span>
                  {row.count > 0 && <Badge>{row.count}</Badge>}
                  <IconChevronRight size={15} className="text-ink-3" />
                </button>
              ))}

            {view === "folder" && (
              <>
                <OptionRow
                  label="No folder"
                  checked={filters.noFolder}
                  onClick={() =>
                    onChange({ ...filters, noFolder: !filters.noFolder })
                  }
                />
                {folders.map((f) => (
                  <OptionRow
                    key={f.id}
                    label={f.name}
                    checked={filters.folderIds.includes(f.id)}
                    onClick={() =>
                      onChange({
                        ...filters,
                        folderIds: toggle(filters.folderIds, f.id),
                      })
                    }
                  />
                ))}
              </>
            )}

            {view === "status" &&
              STATUS_OPTIONS.map((o) => (
                <OptionRow
                  key={o.value}
                  label={o.label}
                  checked={filters.status === o.value}
                  onClick={() =>
                    onChange({
                      ...filters,
                      status: filters.status === o.value ? null : o.value,
                    })
                  }
                />
              ))}

            {view === "tags" &&
              (tagNames.length === 0 ? (
                <div className="px-2.5 py-2 text-[13px] text-ink-3">No tags yet</div>
              ) : (
                tagNames.map((name) => (
                  <OptionRow
                    key={name}
                    label={`#${name}`}
                    checked={filters.tags.includes(name)}
                    onClick={() =>
                      onChange({ ...filters, tags: toggle(filters.tags, name) })
                    }
                  />
                ))
              ))}

            {view === "priority" &&
              PRIORITY_OPTIONS.map((o) => (
                <OptionRow
                  key={o.value}
                  label={o.label}
                  checked={filters.priorities.includes(o.value)}
                  onClick={() =>
                    onChange({
                      ...filters,
                      priorities: toggle(filters.priorities, o.value),
                    })
                  }
                />
              ))}
          </div>

          {activeCount > 0 && (
            <ClearButton
              label="Clear filters"
              onClick={() => onChange(DEFAULT_TODO_FILTERS)}
            />
          )}
        </div>
      )}
    </div>
  );
}

function TodoGroupMenu({
  value,
  onChange,
}: {
  value: TodoGroupBy;
  onChange: (groupBy: TodoGroupBy) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Group by"
          aria-label="Group by"
          className={cn(triggerClass, value && triggerActiveClass)}
        >
          <IconLayoutList size={18} className="max-md:size-5" />
          {value && <span className={markerClass} />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-[200px]">
        <DropdownMenuLabel>Group by</DropdownMenuLabel>
        {GROUP_OPTIONS.map((o) => (
          <DropdownMenuCheckboxItem
            key={o.value}
            checked={value === o.value}
            onCheckedChange={(checked) => onChange(checked ? o.value : null)}
          >
            {o.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TodoSortMenu({
  sort,
  onChange,
}: {
  sort: TodoSort;
  onChange: (sort: TodoSort) => void;
}) {
  const { open, setOpen, ref } = usePopover();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        title="Sort"
        aria-label="Sort"
        onClick={() => setOpen(!open)}
        className={cn(
          triggerClass,
          "rounded-r-full",
          sort.key && triggerActiveClass,
        )}
      >
        <IconArrowsSort size={18} className="max-md:size-5" />
        {sort.key && <span className={markerClass} />}
      </button>
      {open && (
        <div className={cn(panelClass, "w-[200px]")}>
          <div className="p-1.5">
            <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-3">
              Sort by
            </div>
            {SORT_OPTIONS.map((o) => (
              <OptionRow
                key={o.value}
                label={o.label}
                checked={sort.key === o.value}
                onClick={() =>
                  onChange(
                    sort.key === o.value
                      ? { ...sort, key: null }
                      : { ...sort, key: o.value },
                  )
                }
              />
            ))}
            {sort.key && (
              <>
                <div className="my-1.5 h-px bg-line" />
                {(["desc", "asc"] as const).map((order) => (
                  <OptionRow
                    key={order}
                    label={ORDER_LABELS[sort.key as TodoSortKey][order]}
                    checked={sort.order === order}
                    onClick={() => onChange({ ...sort, order })}
                  />
                ))}
              </>
            )}
          </div>
          {sort.key && (
            <ClearButton
              label="Clear sort"
              onClick={() => onChange(DEFAULT_TODO_SORT)}
            />
          )}
        </div>
      )}
    </div>
  );
}

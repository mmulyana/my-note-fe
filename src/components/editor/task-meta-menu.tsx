import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconCalendar, IconCheck, IconFlag, IconTag } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { exitSuggestion } from "@tiptap/suggestion";
import { request } from "@/lib/api-client";
import type { IApi, TodoPriority } from "@/lib/types";
import { urls } from "@/lib/urls";
import { cn } from "@/lib/utils";
import type { SlashState } from "./extensions/slash-command";
import {
  TaskMetaPluginKey,
  findTaskItemPos,
} from "./extensions/task-meta-command";
import { toLabelName } from "./extensions/label-tag";
import { DatePicker } from "./date-picker";
import { TaskPriority } from "./task-checkbox";

type MetaKey = "deadline" | "priority" | "tags";

interface Command {
  key: MetaKey;
  label: string;
  icon: React.ReactNode;
}

interface Picker {
  key: MetaKey;
  taskPos: number;
  rect: DOMRect;
}

interface TaskMetaMenuProps {
  editor: Editor;
  state: SlashState | null;
  keyHandlerRef: { current: (event: KeyboardEvent) => boolean };
}

const COMMANDS: Command[] = [
  { key: "deadline", label: "deadline", icon: <IconCalendar size={15} /> },
  { key: "priority", label: "priority", icon: <IconFlag size={15} /> },
  { key: "tags", label: "tags", icon: <IconTag size={15} /> },
];

const PRIORITIES: { value: TodoPriority; label: string }[] = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "", label: "None" },
];

const MENU_W = 200;
const FLIP_BELOW = 340;

function place(rect: DOMRect, width: number) {
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
  const flip = window.innerHeight - rect.bottom < FLIP_BELOW;
  return flip
    ? { left, bottom: window.innerHeight - rect.top + 6 }
    : { left, top: rect.bottom + 6 };
}

export function TaskMetaMenu({ editor, state, keyHandlerRef }: TaskMetaMenuProps) {
  const [active, setActive] = useState(0);
  const [picker, setPicker] = useState<Picker | null>(null);

  const query = state?.query.trim().toLowerCase() ?? "";
  const items = useMemo(
    () => COMMANDS.filter((c) => c.label.startsWith(query)),
    [query],
  );

  useEffect(() => setActive(0), [query]);

  const choose = (command: Command) => {
    if (!state) return;
    const rect = state.clientRect?.();
    const taskPos = findTaskItemPos(editor.state, state.range.from);
    editor.chain().focus().deleteRange(state.range).run();
    if (rect && taskPos !== null) {
      setPicker({ key: command.key, taskPos, rect });
    }
  };

  const closePicker = () => {
    setPicker(null);
    editor.commands.focus();
  };

  const apply = (
    attrs: { deadline?: string | null; priority?: TodoPriority; tags?: string[] },
    keepOpen = false,
  ) => {
    if (!picker) return;
    const { taskPos } = picker;
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const node = tr.doc.nodeAt(taskPos);
        if (!node || node.type.name !== "taskItem") return false;
        tr.setNodeMarkup(taskPos, undefined, { ...node.attrs, ...attrs });
        return true;
      })
      .run();
    if (!keepOpen) setPicker(null);
  };

  keyHandlerRef.current = (event) => {
    if (!state || items.length === 0) return false;
    if (event.key === "Escape") {
      event.stopPropagation();
      exitSuggestion(editor.view, TaskMetaPluginKey);
      return true;
    }
    if (event.key === "ArrowDown") {
      setActive((i) => (i + 1) % items.length);
      return true;
    }
    if (event.key === "ArrowUp") {
      setActive((i) => (i - 1 + items.length) % items.length);
      return true;
    }
    if (event.key === "Enter" || event.key === "Tab") {
      choose(items[Math.min(active, items.length - 1)]);
      return true;
    }
    return false;
  };

  if (picker) {
    const node = editor.state.doc.nodeAt(picker.taskPos);
    return (
      <PickerShell rect={picker.rect} width={picker.key === "deadline" ? 256 : MENU_W} onClose={closePicker}>
        {picker.key === "tags" ? (
          <TagList
            value={Array.isArray(node?.attrs.tags) ? (node?.attrs.tags as string[]) : []}
            onChange={(tags) => apply({ tags }, true)}
            onCancel={closePicker}
          />
        ) : picker.key === "deadline" ? (
          <DatePicker
            value={(node?.attrs.deadline as string | null) ?? null}
            onPick={(deadline) => apply({ deadline })}
            onCancel={closePicker}
          />
        ) : (
          <PriorityList
            value={((node?.attrs.priority as TodoPriority) ?? "")}
            onPick={(priority) => apply({ priority })}
            onCancel={closePicker}
          />
        )}
      </PickerShell>
    );
  }

  const rect = state?.clientRect?.();
  if (!state || !rect || items.length === 0) return null;

  return createPortal(
    <div
      role="listbox"
      aria-label="Task details"
      className="fixed z-60 rounded-xl border border-line-2 bg-surface p-1 shadow-card-lg"
      style={{ ...place(rect, MENU_W), width: MENU_W }}
      onMouseDown={(e) => e.preventDefault()}
    >
      {items.map((item, index) => (
        <button
          key={item.key}
          type="button"
          role="option"
          aria-selected={index === active}
          tabIndex={-1}
          onClick={() => choose(item)}
          onMouseEnter={() => setActive(index)}
          className={cn(
            "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink-2 outline-none",
            index === active && "bg-surface-hi text-ink",
          )}
        >
          <span className="text-ink-3">{item.icon}</span>
          <span>@{item.label}</span>
          {index === active && (
            <kbd className="ml-auto flex-none rounded-[5px] border border-line bg-surface px-1.5 py-px font-sans text-[10px] font-medium text-ink-3">
              Enter
            </kbd>
          )}
        </button>
      ))}
    </div>,
    document.body,
  );
}

export function PickerShell({
  rect,
  width,
  onClose,
  children,
}: {
  rect: DOMRect;
  width: number;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [onClose]);

  return createPortal(
    <div
      ref={ref}
      data-picker-shell
      // note: dialog modal memberi body pointer-events none, jadi picker di portal harus mengaktifkannya lagi
      className="pointer-events-auto fixed z-60 rounded-xl border border-line-2 bg-surface shadow-card-lg"
      style={{ ...place(rect, width), width }}
    >
      {children}
    </div>,
    document.body,
  );
}

export function PriorityList({
  value,
  onPick,
  onCancel,
}: {
  value: TodoPriority;
  onPick: (value: TodoPriority) => void;
  onCancel: () => void;
}) {
  const [active, setActive] = useState(() =>
    Math.max(0, PRIORITIES.findIndex((p) => p.value === value)),
  );
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.focus();
  }, [active]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % PRIORITIES.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i - 1 + PRIORITIES.length) % PRIORITIES.length);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <div ref={listRef} role="listbox" aria-label="Priority" className="p-1" onKeyDown={onKeyDown}>
      {PRIORITIES.map((p, index) => (
        <button
          key={p.value || "none"}
          type="button"
          role="option"
          data-index={index}
          aria-selected={p.value === value}
          tabIndex={index === active ? 0 : -1}
          onClick={() => onPick(p.value)}
          onMouseEnter={() => setActive(index)}
          className={cn(
            "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink-2 outline-none",
            index === active && "bg-surface-hi text-ink",
          )}
        >
          <span className="grid w-4 place-items-center">
            <TaskPriority priority={p.value} />
          </span>
          <span>{p.label}</span>
          {p.value === value && (
            <span className="ml-auto text-[11px] text-ink-3">Current</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function TagList({
  value,
  onChange,
  onCancel,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  onCancel: () => void;
}) {
  const [selected, setSelected] = useState(value);
  const [query, setQuery] = useState("");
  const { data } = useQuery({
    queryKey: ["notes", "todo-tags"],
    queryFn: () => request<IApi<{ name: string; count: number }[]>>(urls.TodoTags),
    staleTime: 30_000,
  });

  const q = query.trim().toLowerCase().replace(/^#/, "");
  const name = toLabelName(q);
  const known = (data?.data ?? []).map((t) => t.name);
  const options = [
    ...selected,
    ...known.filter((n) => !selected.includes(n)),
  ].filter((n) => n.includes(q));
  const canCreate = Boolean(name) && !options.includes(name as string);

  const toggle = (tag: string) => {
    const next = selected.includes(tag)
      ? selected.filter((t) => t !== tag)
      : [...selected, tag];
    setSelected(next);
    onChange(next);
    setQuery("");
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!q) onCancel();
      else if (options[0]) toggle(options[0]);
      else if (name) toggle(name);
    }
  };

  return (
    <div className="p-1" onKeyDown={onKeyDown}>
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Find or add a tag"
        className="mb-1 w-full rounded-lg border-0 bg-surface-2 px-2 py-1.5 text-[13px] text-ink outline-none placeholder:text-ink-3"
      />
      <div role="listbox" aria-label="Tags" className="max-h-48 overflow-y-auto">
        {options.map((tag) => (
          <button
            key={tag}
            type="button"
            role="option"
            aria-selected={selected.includes(tag)}
            onClick={() => toggle(tag)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink-2 outline-none hover:bg-surface-hi hover:text-ink"
          >
            <span className="min-w-0 flex-1 truncate">#{tag}</span>
            {selected.includes(tag) && <IconCheck size={14} className="flex-none text-brand" />}
          </button>
        ))}
        {canCreate && (
          <button
            type="button"
            onClick={() => toggle(name as string)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink-2 outline-none hover:bg-surface-hi hover:text-ink"
          >
            Add #{name}
          </button>
        )}
      </div>
    </div>
  );
}

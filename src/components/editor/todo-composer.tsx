import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconCalendar, IconFlag, IconPlus, IconTag } from "@tabler/icons-react";
import { DatePicker } from "@/components/editor/date-picker";
import { TaskBadges } from "@/components/editor/task-checkbox";
import { PickerShell, PriorityList, TagList } from "@/components/editor/task-meta-menu";
import { request } from "@/lib/api-client";
import type { TodoPriority } from "@/lib/types";
import { urls } from "@/lib/urls";
import { cn, newId } from "@/lib/utils";

type MetaKey = "deadline" | "priority" | "tags";

export interface TodoValues {
  text: string;
  priority: TodoPriority;
  deadline: string | null;
  tags: string[];
}

const COMMANDS: { key: MetaKey; icon: React.ReactNode }[] = [
  { key: "deadline", icon: <IconCalendar size={15} /> },
  { key: "priority", icon: <IconFlag size={15} /> },
  { key: "tags", icon: <IconTag size={15} /> },
];

const MENU_WIDTH = 200;

function menuPlacement(rect: DOMRect, above: boolean) {
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - MENU_WIDTH - 8));
  return above
    ? { left, bottom: window.innerHeight - rect.top + 6 }
    : { left, top: rect.bottom + 6 };
}

// note: "@" hanya dianggap perintah kalau berada di awal kata, seperti di editor note
function findToken(value: string, caret: number): { start: number; query: string } | null {
  const before = value.slice(0, caret);
  const start = before.lastIndexOf("@");
  if (start === -1) return null;
  if (start > 0 && !/\s/.test(before[start - 1])) return null;
  const query = before.slice(start + 1);
  return /\s/.test(query) ? null : { start, query };
}

interface TodoInputProps {
  initial?: TodoValues;
  placeholder?: string;
  onSubmit: (values: TodoValues) => void;
  resetOnSubmit?: boolean;
  onCancel?: () => void;
  submitOnBlur?: boolean;
  autoFocus?: boolean;
  menuAbove?: boolean;
  inline?: boolean;
  stacked?: boolean;
}

export function TodoInput({
  initial,
  placeholder,
  onSubmit,
  resetOnSubmit = false,
  onCancel,
  submitOnBlur = false,
  autoFocus = false,
  menuAbove = false,
  inline = false,
  stacked = false,
}: TodoInputProps) {
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [text, setText] = useState(initial?.text ?? "");
  const [priority, setPriority] = useState<TodoPriority>(initial?.priority ?? "");
  const [deadline, setDeadline] = useState<string | null>(initial?.deadline ?? null);
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [token, setToken] = useState<{ start: number; query: string } | null>(null);
  const [picker, setPicker] = useState<{ key: MetaKey; rect: DOMRect } | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!autoFocus) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [autoFocus]);

  const items = token ? COMMANDS.filter((c) => c.key.startsWith(token.query.toLowerCase())) : [];
  const menuOpen = items.length > 0;

  const submit = () => {
    const value = text.trim();
    if (!value) {
      onCancel?.();
      return;
    }
    onSubmit({ text: value, priority, deadline, tags });
    if (resetOnSubmit) {
      setText("");
      setPriority("");
      setDeadline(null);
      setTags([]);
      setToken(null);
    }
  };

  const choose = (key: MetaKey) => {
    const input = inputRef.current;
    if (!input || !token) return;
    setText(text.slice(0, token.start) + text.slice(token.start + 1 + token.query.length));
    setToken(null);
    setPicker({ key, rect: input.getBoundingClientRect() });
  };

  const closePicker = () => {
    setPicker(null);
    inputRef.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (menuOpen) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((i) => (i + 1) % items.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((i) => (i - 1 + items.length) % items.length);
      } else if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        choose(items[Math.min(active, items.length - 1)].key);
      } else if (event.key === "Escape") {
        event.stopPropagation();
        setToken(null);
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape" && onCancel) {
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <div className={cn("relative min-w-0", inline ? "[&_.task-badges]:-my-0.5" : "flex-1")}>
      <div className={cn("min-w-0", !stacked && "flex items-center")}>
        {stacked ? (
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            onChange={(e) => {
              const value = e.target.value.replace(/\n/g, " ");
              setText(value);
              setToken(findToken(value, e.target.selectionStart ?? value.length));
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setToken(null)}
            placeholder={placeholder}
            enterKeyHint="done"
            className="block w-full resize-none appearance-none border-0 bg-transparent p-0 text-[14px] leading-[18px] text-ink outline-none field-sizing-content placeholder:text-ink-3"
          />
        ) : (
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setToken(findToken(e.target.value, e.target.selectionStart ?? e.target.value.length));
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => {
              setToken(null);
              // note: picker ada di portal, jadi blur karena membukanya bukan tanda selesai mengedit
              if (submitOnBlur && !picker) submit();
            }}
            placeholder={placeholder}
            enterKeyHint="done"
            size={1}
            className={cn(
              "h-[18px] min-w-0 appearance-none border-0 bg-transparent p-0 text-[14px] leading-[18px] text-ink outline-none placeholder:text-ink-3",
              inline ? "max-w-full field-sizing-content" : "flex-1",
            )}
          />
        )}
        {stacked ? (
          <div className="mt-1.5 empty:hidden">
            <TaskBadges priority={priority} deadline={deadline} tags={tags} checked={false} />
          </div>
        ) : (
          <TaskBadges priority={priority} deadline={deadline} tags={tags} checked={false} />
        )}
      </div>

      {menuOpen && inputRef.current && createPortal(
        <div
          role="listbox"
          aria-label="Todo details"
          data-picker-shell
          // note: sheet memotong anak absolut (overflow hidden) dan dialog modal mematikan pointer-events body
          className="pointer-events-auto fixed z-60 w-50 rounded-xl border border-line-2 bg-surface p-1 shadow-card-lg"
          style={menuPlacement(inputRef.current.getBoundingClientRect(), menuAbove)}
          onMouseDown={(e) => e.preventDefault()}
        >
          {items.map((item, index) => (
            <button
              key={item.key}
              type="button"
              role="option"
              aria-selected={index === active}
              tabIndex={-1}
              onClick={() => choose(item.key)}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink-2 outline-none",
                index === active && "bg-surface-hi text-ink",
              )}
            >
              <span className="text-ink-3">{item.icon}</span>
              <span>@{item.key}</span>
            </button>
          ))}
        </div>,
        document.body,
      )}

      {picker && (
        <PickerShell rect={picker.rect} width={picker.key === "deadline" ? 256 : 200} onClose={closePicker}>
          {picker.key === "tags" ? (
            <TagList value={tags} onChange={setTags} onCancel={closePicker} />
          ) : picker.key === "deadline" ? (
            <DatePicker
              value={deadline}
              onPick={(value) => {
                setDeadline(value);
                closePicker();
              }}
              onCancel={closePicker}
            />
          ) : (
            <PriorityList
              value={priority}
              onPick={(value) => {
                setPriority(value);
                closePicker();
              }}
              onCancel={closePicker}
            />
          )}
        </PickerShell>
      )}
    </div>
  );
}

export function TodoComposer({
  menuAbove = false,
  stacked = false,
  onCreated,
}: {
  menuAbove?: boolean;
  stacked?: boolean;
  onCreated?: () => void;
}) {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: (values: TodoValues) =>
      request(urls.Todos, { method: "POST", body: { id: newId(), ...values } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });

  return (
    <div className={cn("flex gap-2.5 rounded-[16px] bg-surface px-3 py-2.5", stacked ? "items-start" : "items-center")}>
      <span className="grid h-[18px] w-[18px] flex-none place-items-center text-ink-3">
        <IconPlus size={17} />
      </span>
      <TodoInput
        placeholder="Add a todo, @ for priority, deadline or tags"
        resetOnSubmit
        menuAbove={menuAbove}
        stacked={stacked}
        onSubmit={(values) => {
          mutate(values);
          onCreated?.();
        }}
      />
    </div>
  );
}

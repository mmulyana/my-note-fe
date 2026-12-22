import { useEffect, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  value: string | null;
  onPick: (value: string | null) => void;
  onCancel: () => void;
  hideClear?: boolean;
}

const WEEK_OPTS = { weekStartsOn: 1 } as const;

const toValue = (date: Date) => format(date, "yyyy-MM-dd");

export function DatePicker({ value, onPick, onCancel, hideClear = false }: DatePickerProps) {
  const parsed = value ? parseISO(value) : null;
  const selected = parsed && isValid(parsed) ? parsed : null;
  const today = new Date();

  const [focused, setFocused] = useState<Date>(selected ?? today);
  const [month, setMonth] = useState<Date>(startOfMonth(focused));
  const gridRef = useRef<HTMLDivElement>(null);

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), WEEK_OPTS),
    end: endOfWeek(endOfMonth(month), WEEK_OPTS),
  });
  const weekdays = days.slice(0, 7);

  useEffect(() => {
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-day="${toValue(focused)}"]`)
      ?.focus();
  }, [focused, month]);

  const moveFocus = (next: Date) => {
    setFocused(next);
    if (!isSameMonth(next, month)) setMonth(startOfMonth(next));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    if (event.key in step) {
      event.preventDefault();
      moveFocus(addDays(focused, step[event.key]));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      moveFocus(addMonths(focused, event.key === "PageUp" ? -1 : 1));
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  };

  const quick = [
    { label: "Today", date: today },
    { label: "Tomorrow", date: addDays(today, 1) },
    { label: "Next week", date: addDays(today, 7) },
  ];

  return (
    <div className="flex w-64 flex-col gap-2 p-2" onKeyDown={onKeyDown}>
      <div className="flex gap-1">
        {quick.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => onPick(toValue(q.date))}
            className="h-7 flex-1 cursor-pointer rounded-lg border border-line text-[11px] font-medium text-ink-2 transition-colors hover:bg-surface-hi hover:text-ink"
          >
            {q.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between px-1">
        <span className="text-[13px] font-medium text-ink">
          {format(month, "MMMM yyyy")}
        </span>
        <div className="flex gap-0.5">
          <NavButton label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
            <IconChevronLeft size={14} />
          </NavButton>
          <NavButton label="Next month" onClick={() => setMonth(addMonths(month, 1))}>
            <IconChevronRight size={14} />
          </NavButton>
        </div>
      </div>

      <div ref={gridRef} role="grid" aria-label={format(month, "MMMM yyyy")} className="grid grid-cols-7 gap-0.5">
        {weekdays.map((day) => (
          <span
            key={day.toISOString()}
            className="grid h-6 place-items-center text-[10.5px] font-medium text-ink-3"
          >
            {format(day, "EEEEEE")}
          </span>
        ))}
        {days.map((day) => {
          const isSelected = selected !== null && isSameDay(day, selected);
          const isFocused = isSameDay(day, focused);
          return (
            <button
              key={day.toISOString()}
              type="button"
              role="gridcell"
              data-day={toValue(day)}
              aria-selected={isSelected}
              aria-label={format(day, "d MMMM yyyy")}
              tabIndex={isFocused ? 0 : -1}
              onClick={() => onPick(toValue(day))}
              className={cn(
                "grid h-8 cursor-pointer place-items-center rounded-lg text-[12px] outline-none transition-colors hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-line-2",
                isSameMonth(day, month) ? "text-ink" : "text-ink-3/60",
                isSameDay(day, today) && "font-semibold text-[#e06c75]",
                isSelected && "bg-ink text-surface hover:bg-ink",
              )}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>

      {selected && !hideClear && (
        <button
          type="button"
          onClick={() => onPick(null)}
          className="h-7 w-full cursor-pointer rounded-lg border border-line text-[11px] font-medium text-ink-3 transition-colors hover:text-red-500"
        >
          Clear deadline
        </button>
      )}
    </div>
  );
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      tabIndex={-1}
      onClick={onClick}
      className="grid h-6 w-6 cursor-pointer place-items-center rounded-md text-ink-3 transition-colors hover:bg-surface-hi hover:text-ink"
    >
      {children}
    </button>
  );
}

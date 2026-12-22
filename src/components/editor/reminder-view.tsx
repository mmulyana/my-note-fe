import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { IconBellRinging, IconCalendar } from "@tabler/icons-react";
import { format, isValid, parseISO } from "date-fns";
import { hasReminderTime, reminderCountdown } from "@/lib/reminder";
import { DatePicker } from "./date-picker";
import type { ReminderAttrs } from "./extensions/reminder";
import { cn } from "@/lib/utils";

const POPUP_W = 256;

export function ReminderView({
  node,
  selected,
  updateAttributes,
  editor,
}: ReactNodeViewProps) {
  const { title, date, time } = node.attrs as ReminderAttrs;
  const parsed = date ? parseISO(date) : null;
  const target = parsed && isValid(parsed) ? parsed : null;

  const hasTime = hasReminderTime(time);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!hasTime) return;
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, [hasTime]);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  const openPicker = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setPos({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - POPUP_W - 8)),
        top: rect.bottom + 6,
      });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (popupRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const result = reminderCountdown(date, time, now);
  const overdue = result?.overdue ?? false;

  return (
    <NodeViewWrapper
      className="rich-reminder-wrap"
      data-drag-handle
      data-selected={selected ? "true" : undefined}
    >
      <div className="rich-reminder" data-overdue={overdue ? "true" : undefined}>
        <IconBellRinging size={18} stroke={1.8} className="rich-reminder-icon" />

        <div className="rich-reminder-main">
          <input
            className="rich-reminder-title"
            value={title}
            placeholder="Reminder"
            readOnly={!editor.isEditable}
            onChange={(e) => updateAttributes({ title: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          <button
            ref={triggerRef}
            type="button"
            disabled={!editor.isEditable}
            onClick={openPicker}
            className="rich-reminder-date"
          >
            <IconCalendar size={13} stroke={1.8} />
            {target
              ? `${format(target, "d MMM yyyy")}${hasTime ? `, ${time}` : ""}`
              : "Pick a date"}
          </button>
        </div>

        {result && (
          <div className="rich-reminder-count">
            <span className="rich-reminder-days">{result.value}</span>
            {result.unit && <span className="rich-reminder-unit">{result.unit}</span>}
          </div>
        )}
      </div>

      {open &&
        createPortal(
          <div
            ref={popupRef}
            className={cn(
              "fixed z-60 rounded-xl border border-line-2 bg-surface shadow-card-lg",
            )}
            style={{ left: pos.left, top: pos.top, width: POPUP_W }}
          >
            <DatePicker
              value={date || null}
              onPick={(value) => {
                // note: picker tetap terbuka supaya jam bisa diisi setelah tanggal
                updateAttributes(value ? { date: value } : { date: "", time: "" });
                if (!value) setOpen(false);
              }}
              onCancel={() => setOpen(false)}
              hideClear
            />
            <div className="flex items-center gap-2 border-t border-line px-3 py-2">
              <label
                htmlFor="reminder-time"
                className="text-[11px] font-medium text-ink-3"
              >
                Time
              </label>
              <input
                id="reminder-time"
                type="time"
                value={hasTime ? time : ""}
                onChange={(e) => updateAttributes({ time: e.target.value })}
                className="h-7 flex-1 rounded-lg border border-line bg-transparent px-2 text-[12px] text-ink outline-none focus:border-line-2"
              />
              {hasTime && (
                <button
                  type="button"
                  onClick={() => updateAttributes({ time: "" })}
                  className="cursor-pointer text-[11px] font-medium text-ink-3 hover:text-red-500"
                >
                  Clear
                </button>
              )}
            </div>
            {target && (
              <div className="px-2 pb-2">
                <button
                  type="button"
                  onClick={() => {
                    updateAttributes({ date: "", time: "" });
                    setOpen(false);
                  }}
                  className="h-7 w-full cursor-pointer rounded-lg border border-line text-[11px] font-medium text-ink-3 transition-colors hover:text-red-500"
                >
                  Clear deadline
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </NodeViewWrapper>
  );
}

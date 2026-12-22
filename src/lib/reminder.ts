import {
  differenceInCalendarDays,
  differenceInMinutes,
  isValid,
  parseISO,
} from "date-fns";

export interface ReminderCountdown {
  value: string;
  unit: string;
  overdue: boolean;
}

const TIME_RE = /^\d{2}:\d{2}$/;

export const hasReminderTime = (time: string) => TIME_RE.test(time);

function fromDays(days: number): ReminderCountdown {
  if (days === 0) return { value: "Today", unit: "", overdue: false };
  const abs = Math.abs(days);
  const unit = abs === 1 ? "day" : "days";
  return {
    value: String(abs),
    unit: `${unit} ${days > 0 ? "left" : "ago"}`,
    overdue: days < 0,
  };
}

function fromMinutes(total: number): ReminderCountdown {
  const abs = Math.abs(total);
  if (abs < 1) return { value: "Now", unit: "", overdue: false };
  const d = Math.floor(abs / 1440);
  const h = Math.floor((abs % 1440) / 60);
  const m = abs % 60;
  const parts = [d && `${d}d`, h && `${h}h`, !d && m && `${m}m`].filter(Boolean);
  return {
    value: parts.join(" "),
    unit: total > 0 ? "left" : "ago",
    overdue: total < 0,
  };
}

export function reminderCountdown(
  date: string,
  time: string,
  now: Date,
): ReminderCountdown | null {
  const parsed = date ? parseISO(date) : null;
  if (!parsed || !isValid(parsed)) return null;

  if (!hasReminderTime(time)) {
    return fromDays(differenceInCalendarDays(parsed, now));
  }
  const [h, m] = time.split(":").map(Number);
  const at = new Date(parsed);
  at.setHours(h, m, 0, 0);
  return fromMinutes(differenceInMinutes(at, now, { roundingMethod: "round" }));
}

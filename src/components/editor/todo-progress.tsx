import { cn } from "@/lib/utils";
import { CircularProgress } from "./circular-progress";

interface TodoProgressProps {
  done: number;
  total: number;
  className?: string;
  hideCount?: boolean;
  size?: number;
}

export function TodoProgress({
  done,
  total,
  className,
  hideCount,
  size = 14,
}: TodoProgressProps) {
  if (total === 0) return null;

  return (
    <div
      className={cn(
        "border rounded-full flex items-center gap-1 h-5 border-line px-1 pl-0.5",
        className,
      )}
    >
      <CircularProgress value={done} total={total} size={size} />
      {!hideCount && (
        <p className="font-semibold text-xs text-ink-2">
          {done}
          <span className="opacity-60">/{total}</span>
        </p>
      )}
    </div>
  );
}

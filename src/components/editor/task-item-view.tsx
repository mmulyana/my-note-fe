import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { cn } from "@/lib/utils";

export function TaskItemView({ node, updateAttributes }: ReactNodeViewProps) {
  const checked = Boolean(node.attrs.checked);
  const deadline: string | null = node.attrs.deadline ?? null;
  const today: string | null = node.attrs.today ?? null;

  return (
    <NodeViewWrapper
      as="li"
      data-type="taskItem"
      data-checked={checked}
      data-deadline={deadline ?? undefined}
      data-today={today ?? undefined}
    >
      <div className="flex gap-2 items-start">
          <label
            contentEditable={false}
            className="flex-none cursor-pointer select-none mt-[0.15em]"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => updateAttributes({ checked: e.target.checked })}
              style={{
                position: "absolute",
                opacity: 0,
                width: 0,
                height: 0,
                pointerEvents: "none",
              }}
            />
            <span
              className={cn(
                "flex items-center justify-center w-touch-checkbox h-touch-checkbox rounded-check transition-[background-color,border-color] duration-200",
                checked
                  ? "bg-check-on"
                  : "border-[1.5px] border-check-off-border",
              )}
            >
              <svg
                viewBox="0 0 10 8"
                fill="none"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  width: "var(--check-mark-w)",
                  height: "var(--check-mark-h)",
                }}
              >
                <path
                  d="M 1 3.5 L 3.8 6.3 L 9 1"
                  stroke="white"
                  style={{
                    strokeDasharray: 14,
                    strokeDashoffset: checked ? 0 : 14,
                    transition:
                      "stroke-dashoffset 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
                  }}
                />
              </svg>
            </span>
          </label>

        <NodeViewContent as="div" className="flex-1 min-w-0" />
      </div>
    </NodeViewWrapper>
  );
}

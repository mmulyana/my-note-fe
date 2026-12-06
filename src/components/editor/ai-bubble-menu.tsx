import { useEffect, useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import type { AiAction } from "@/lib/ai-stream";
import { SparklesIcon } from "@/components/icons";
import { AiPromptInput } from "./ai-prompt-input";
import { HIGHLIGHT_COLORS } from "./extensions/highlight";
import { cn } from "@/lib/utils";

const QUICK_ACTIONS: { label: string; action: AiAction }[] = [
  { label: "Rewrite", action: "rewrite" },
  { label: "Shorten", action: "shorten" },
  { label: "Fix grammar", action: "fix_grammar" },
];

interface AiBubbleMenuProps {
  editor: Editor;
  onRun: (action: AiAction, prompt?: string) => void;
  busy: boolean;
}

// note: entry point for selected text
export function AiBubbleMenu({ editor, onRun, busy }: AiBubbleMenuProps) {
  const [asking, setAsking] = useState(false);
  const activeHighlight = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e.isActive("highlight") ? ((e.getAttributes("highlight").color as string) ?? null) : null,
  });

  useEffect(() => {
    const onSelection = () => {
      if (editor.state.selection.empty) setAsking(false);
    };
    editor.on("selectionUpdate", onSelection);
    return () => {
      editor.off("selectionUpdate", onSelection);
    };
  }, [editor]);

  const btn =
    "h-7 px-2 rounded-md text-[12px] text-ink-2 transition-colors hover:bg-surface-hi hover:text-ink outline-none cursor-pointer";

  return (
    <BubbleMenu
      editor={editor}
      className="z-60"
      options={{ placement: "top", offset: 8 }}
      shouldShow={({ editor: e, state }) =>
        e.isEditable && !state.selection.empty && !e.isActive("codeBlock")
      }
    >
      {busy ? null : (
        <div
          className="flex flex-col gap-1.5 rounded-xl border border-line-2 bg-surface p-1 shadow-card-lg"
          // keep the editor selection while clicking inside the menu
          onMouseDown={(e) => {
            if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
          }}
        >
          {asking ? (
            <AiPromptInput
              onSubmit={(prompt) => {
                setAsking(false);
                onRun("ask", prompt);
              }}
              onCancel={() => {
                setAsking(false);
                editor.commands.focus();
              }}
            />
          ) : (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                className={`${btn} flex items-center gap-1 font-medium text-ink`}
                onClick={() => setAsking(true)}
              >
                <SparklesIcon className="size-3.5" />
                Ask AI
              </button>
              <span className="w-px h-4 bg-line mx-0.5" />
              {QUICK_ACTIONS.map(({ label, action }) => (
                <button
                  key={action}
                  type="button"
                  className={btn}
                  onClick={() => onRun(action)}
                >
                  {label}
                </button>
              ))}
              <span className="w-px h-4 bg-line mx-0.5" />
              {HIGHLIGHT_COLORS.map((color) => {
                const active = activeHighlight === color;
                return (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Highlight ${color}`}
                    aria-pressed={active}
                    title={`Highlight ${color}`}
                    className="grid h-7 w-6 place-items-center rounded-md outline-none cursor-pointer transition-colors hover:bg-surface-hi"
                    onClick={() =>
                      active
                        ? editor.chain().focus().unsetHighlight().run()
                        : editor.chain().focus().setHighlight(color).run()
                    }
                  >
                    <span
                      className={cn(
                        "rich-highlight size-3.5 rounded-full",
                        active && "ring-2 ring-ink/40 ring-offset-1 ring-offset-surface",
                      )}
                      data-color={color}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </BubbleMenu>
  );
}

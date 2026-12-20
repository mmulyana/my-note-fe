import { useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { TodoSheet } from "@/components/common/todo-sheet";
import { TodoComposer } from "@/components/editor/todo-composer";

export function MobileNewTodoButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="New todo"
        onClick={() => setOpen(true)}
        className="glass grid size-12 flex-none cursor-pointer place-items-center rounded-full text-ink transition-transform duration-150 active:scale-95"
      >
        <IconPlus size={22} />
      </button>
      <TodoSheet open={open} onOpenChange={setOpen} title="New todo">
        <TodoComposer stacked menuAbove onCreated={() => setOpen(false)} />
      </TodoSheet>
    </>
  );
}

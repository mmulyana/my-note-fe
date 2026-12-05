import type { ComponentProps } from "react";
import { IconPin, IconPinFilled } from "@tabler/icons-react";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { triggerClass } from "@/components/common/todo-filter-menu";
import { NoteDropdown } from "./note-dropdown";
import { cn } from "@/lib/utils";

type NoteActionsPillProps = Omit<ComponentProps<typeof NoteDropdown>, "className"> & {
  pinned?: boolean;
  onPinned: () => void;
};

export function NoteActionsPill({ pinned, onPinned, ...dropdownProps }: NoteActionsPillProps) {
  return (
    <ButtonGroup className="rounded-full border border-line-2 bg-surface">
      <button
        type="button"
        onClick={onPinned}
        className={cn(
          triggerClass,
          "rounded-l-full outline-none hover:text-amber-400 focus-visible:bg-surface-2",
          pinned && "bg-surface-2 text-amber-500",
        )}
        aria-pressed={Boolean(pinned)}
        aria-label={pinned ? "Unpin note" : "Pin note"}
        title={pinned ? "Unpin note" : "Pin note"}
      >
        {pinned ? (
          <IconPinFilled size={18} className="max-md:size-5" />
        ) : (
          <IconPin size={18} className="max-md:size-5" />
        )}
      </button>
      <ButtonGroupSeparator className="bg-line-2 data-vertical:h-4 data-vertical:self-center" />
      <NoteDropdown
        {...dropdownProps}
        className={cn(
          triggerClass,
          "grid rounded-none rounded-r-full max-md:h-10 max-md:w-11 hover:bg-surface-2 focus-visible:bg-surface-2 data-[state=open]:bg-surface-2",
        )}
        iconSize={18}
      />
    </ButtonGroup>
  );
}

import { IconFile, IconPlus } from "@tabler/icons-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { NOTE_TEMPLATES } from "@/lib/note-templates";
import { MyTemplates } from "@/components/common/my-templates";

export function MobileNewNoteButton() {
  const { openNew, openNewWith, openNewFromTemplate } = useDocumentActions();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label="New note"
          className="glass group grid size-12 flex-none place-items-center rounded-full text-ink transition-transform duration-150 active:scale-95 cursor-pointer"
        >
          <IconPlus
            size={22}
            className="transition-transform duration-200 group-aria-expanded:rotate-45"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-56"
        side="top"
        align="end"
        sideOffset={10}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DropdownMenuItem onSelect={openNew}>
          <IconFile />
          Blank note
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Quick create</DropdownMenuLabel>
        {NOTE_TEMPLATES.map(({ id, label, icon: Icon, build }) => (
          <DropdownMenuItem key={id} onSelect={() => openNewWith(build())}>
            <Icon />
            {label}
          </DropdownMenuItem>
        ))}
              <MyTemplates onPick={openNewFromTemplate} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

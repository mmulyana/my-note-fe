import { IconChevronDown, IconFile, IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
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

interface NewNoteButtonProps {
  sidebar: boolean;
  triggerClassName?: string;
}

export default function NewNoteButton({ sidebar, triggerClassName }: NewNoteButtonProps) {
  const { openNew, openNewWith, openNewFromTemplate } = useDocumentActions();

  const menu = (
    <DropdownMenuContent
      className="w-56"
      align="start"
      onCloseAutoFocus={(e) => e.preventDefault()}
    >
      {!sidebar && (
        <>
          <DropdownMenuItem onSelect={openNew}>
            <IconFile />
            Blank note
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      )}
      <DropdownMenuLabel>Quick create</DropdownMenuLabel>
      {NOTE_TEMPLATES.map(({ id, label, icon: Icon, build }) => (
        <DropdownMenuItem key={id} onSelect={() => openNewWith(build())}>
          <Icon />
          {label}
        </DropdownMenuItem>
      ))}
          <MyTemplates onPick={openNewFromTemplate} />
    </DropdownMenuContent>
  );

  if (!sidebar) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {triggerClassName ? (
            <button type="button" aria-label="New note" className={triggerClassName}>
              <IconPlus size={18} />
            </button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              aria-label="New note"
              className="rounded-md text-ink hover:bg-surface-hi"
            >
              <IconPlus />
            </Button>
          )}
        </DropdownMenuTrigger>
        {menu}
      </DropdownMenu>
    );
  }

  return (
    <div className="flex h-8 w-full items-center rounded-full text-ink/60 transition-colors hover:bg-line/60 hover:text-ink max-md:h-10">
      <button
        type="button"
        onClick={openNew}
        className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 pl-2 text-sm font-medium text-nowrap max-md:text-[15px]"
      >
        <IconPlus className="h-4.5 w-4.5 shrink-0" />
        New note
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="New note from template"
            className="mr-1 grid h-6 w-6 flex-none cursor-pointer place-items-center rounded-full text-ink-3 transition-colors hover:bg-line hover:text-ink aria-expanded:bg-line aria-expanded:text-ink"
          >
            <IconChevronDown size={13} />
          </button>
        </DropdownMenuTrigger>
        {menu}
      </DropdownMenu>
    </div>
  );
}

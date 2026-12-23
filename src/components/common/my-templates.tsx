import { IconTemplate, IconX } from "@tabler/icons-react";
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useTemplateActions, useTemplates } from "@/hooks/use-templates";

interface MyTemplatesProps {
  onPick: (templateId: string) => void;
}

export function MyTemplates({ onPick }: MyTemplatesProps) {
  const { data } = useTemplates();
  const { remove } = useTemplateActions();
  const templates = data?.data ?? [];

  if (templates.length === 0) return null;

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>My templates</DropdownMenuLabel>
      {templates.map((t) => (
        <DropdownMenuItem key={t.id} className="group/tpl" onSelect={() => onPick(t.id)}>
          <IconTemplate />
          <span className="min-w-0 flex-1 truncate">{t.name}</span>
          <button
            type="button"
            aria-label={`Delete template ${t.name}`}
            className="grid size-5 shrink-0 cursor-pointer place-items-center rounded text-ink-3 opacity-0 hover:bg-line hover:text-ink group-hover/tpl:opacity-100 group-focus/tpl:opacity-100 max-md:opacity-100"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (window.confirm(`Delete template "${t.name}"?`)) remove(t.id);
            }}
          >
            <IconX size={12} />
          </button>
        </DropdownMenuItem>
      ))}
    </>
  );
}

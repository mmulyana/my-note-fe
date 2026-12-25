import { IconFilter } from "@tabler/icons-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApi } from "@/hooks/use-api";
import { useLabelFilter } from "@/hooks/use-label-filter";
import type { IApi } from "@/lib/types";
import { urls } from "@/lib/urls";
import { cn } from "@/lib/utils";
import { markerClass, roundGlassClass, triggerActiveClass } from "./todo-filter-menu";

export function LabelFilterMenu() {
  const { labelId, setLabelId } = useLabelFilter();
  const { data } = useApi<IApi<{ id: string; name: string }[]>>({
    url: urls.Labels,
    queryKey: ["labels"],
  });
  const labels = data?.data ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Filter by label"
          aria-label="Filter by label"
          className={cn(roundGlassClass, "mr-1", labelId && triggerActiveClass)}
        >
          <IconFilter size={18} className="max-md:size-5" />
          {labelId && <span className={markerClass} />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[220px]">
        <DropdownMenuLabel>Filter by label</DropdownMenuLabel>
        <div className="thin-scroll max-h-[280px] overflow-y-auto">
          {labels.length === 0 ? (
            <div className="px-2 py-1.5 text-sm text-ink-3">No labels yet</div>
          ) : (
            labels.map((label) => (
              <DropdownMenuCheckboxItem
                key={label.id}
                checked={labelId === label.id}
                onCheckedChange={(checked) =>
                  setLabelId(checked ? label.id : undefined)
                }
              >
                <span className="min-w-0 truncate">#{label.name}</span>
              </DropdownMenuCheckboxItem>
            ))
          )}
        </div>
        {labelId && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setLabelId(undefined)}>
              Clear filter
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

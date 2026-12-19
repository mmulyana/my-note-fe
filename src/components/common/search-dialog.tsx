import { useEffect, useState } from "react";
import { IconSearch } from "@tabler/icons-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useApi } from "@/hooks/use-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useDocumentActions } from "@/hooks/use-document-actions";
import type { IApi, Notes } from "@/lib/types";
import { urls } from "@/lib/urls";
import { buildQuery, cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SearchDialog({ open, onOpenChange }: Props) {
  const { openNote } = useDocumentActions();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const term = useDebouncedValue(query.trim(), 250);

  const { data, isFetching } = useApi<IApi<Notes[]>>({
    url: buildQuery(urls.Notes, { q: term, limit: 8 }),
    queryKey: ["notes", "quick-search", term],
    enabled: open && term.length > 0,
    keepPreviousData: true,
    gcTime: 0,
  });
  const results = term ? (data?.data ?? []) : [];

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [term]);

  const pick = (id: string) => {
    onOpenChange(false);
    openNote(id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    } else if (e.key === "Enter" && results[active]) {
      pick(results[active].id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showClose={false}
        aria-describedby={undefined}
        onKeyDown={onKeyDown}
        className="top-[16%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Search notes</DialogTitle>
        <div className="flex h-12 items-center gap-2.5 border-b border-line px-4">
          <IconSearch size={17} className="flex-none text-ink-3" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes…"
            aria-label="Search notes"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
          />
        </div>
        <div className="thin-scroll max-h-80 overflow-y-auto p-1.5">
          {results.map((note, i) => (
            <button
              key={note.id}
              type="button"
              onClick={() => pick(note.id)}
              onMouseMove={() => setActive(i)}
              className={cn(
                "flex w-full cursor-pointer flex-col gap-0.5 rounded-lg px-3 py-2 text-left",
                i === active && "bg-line/60",
              )}
            >
              <span className="truncate text-sm font-medium text-ink">
                {note.title || "Untitled"}
              </span>
              {note.preview && (
                <span className="truncate text-xs text-ink-3">
                  {note.preview}
                </span>
              )}
            </button>
          ))}
          {term && results.length === 0 && !isFetching && (
            <p className="px-3 py-6 text-center text-sm text-ink-3">
              No notes found
            </p>
          )}
          {!term && (
            <p className="px-3 py-6 text-center text-sm text-ink-3">
              Type to search your notes
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

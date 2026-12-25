import { IconSearch, IconX } from "@tabler/icons-react";
import { useAtom } from "jotai";
import { searchQueryAtom } from "@/store/search";

export function SearchBar() {
  const [query, setQuery] = useAtom(searchQueryAtom);

  return (
    <div className="relative w-full min-w-0">
      <IconSearch
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
      />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !query) return;
          e.preventDefault();
          setQuery("");
        }}
        placeholder="Search notes…"
        aria-label="Search notes"
        className="h-8 w-full rounded-[8px] bg-line/60 pl-9 pr-9 text-sm text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] duration-150"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center h-6 w-6 rounded-md text-ink-3 transition-colors hover:text-ink hover:bg-surface-2"
        >
          <IconX size={15} />
        </button>
      )}
    </div>
  );
}

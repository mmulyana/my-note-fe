import { useState } from "react";
import { IconDots, IconFolderSymlink } from "@tabler/icons-react";
import { Favicon, ItemThumb } from "@/components/collections/item-thumb";
import { TrashIcon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { itemRatio, morphStyle, rememberRatio } from "@/lib/collection";
import type { CollectionItem } from "@/lib/types";

interface ItemCardProps {
  item: CollectionItem;
  morph: boolean;
  onOpen: () => void;
  actions?: { onMove: () => void; onDelete: () => void };
}

export function ItemCard({ item, morph, onOpen, actions }: ItemCardProps) {
  const [ratio, setRatio] = useState(() => itemRatio(item));
  const thumb = (
    <div 
      style={{ aspectRatio: ratio, ...(morph && morphStyle(item)) }}
      className="w-full overflow-hidden"
    >
      <ItemThumb item={item} 
        onRatio={(next) => {
          rememberRatio(item, next);
          setRatio(itemRatio(item));
        }}
      />
    </div>
  );
  const shell =
    "block w-full cursor-pointer overflow-hidden rounded-xl border border-line bg-surface text-left outline-none focus-visible:ring-2 focus-visible:ring-ink/40";

  return (
    <div className="group relative">
      {item.type === "image" ? (
        <button type="button" aria-label="Open image" onClick={onOpen} className={shell}>
          {thumb}
        </button>
      ) : (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          draggable={false}
          className={shell}
        >
          {thumb}
          {item.image && (
            <div className="border-t border-line px-3 py-2.5">
              <p className="line-clamp-2 text-[13px] leading-snug font-medium wrap-anywhere text-ink">
                {item.title || item.url}
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-3">
                <Favicon src={item.favicon} />
                <span className="truncate">{item.siteName}</span>
              </div>
            </div>
          )}
        </a>
      )}

      {actions && (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Item options"
            className="glass absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full text-ink outline-none transition-opacity focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100 pointer-fine:data-[state=open]:opacity-100"
          >
            <IconDots size={16} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-40 bg-surface border-line-2 rounded-md shadow-card-lg py-1 px-0"
          >
            <DropdownMenuItem
              className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer dark:text-white/50"
              onClick={actions.onMove}
            >
              <IconFolderSymlink size={14} />
              Move to
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              className="flex items-center gap-2.5 text-[13px] rounded-none cursor-pointer"
              onClick={actions.onDelete}
            >
              <TrashIcon className="size-3.5" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

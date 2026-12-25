import { IconPlus } from "@tabler/icons-react";
import { NewCollectionMenu } from "@/components/collections/new-collection-menu";

export function MobileNewCollectionButton() {
  return (
    <NewCollectionMenu side="top" align="end" sideOffset={10}>
      <button
        type="button"
        aria-label="New collection or item"
        className="glass group grid size-12 flex-none cursor-pointer place-items-center rounded-full text-ink transition-transform duration-150 active:scale-95"
      >
        <IconPlus
          size={22}
          className="transition-transform duration-200 group-aria-expanded:rotate-45"
        />
      </button>
    </NewCollectionMenu>
  );
}

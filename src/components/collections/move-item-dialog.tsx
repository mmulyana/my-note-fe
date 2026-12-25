import { useEffect, useState } from "react";
import { IconCheck } from "@tabler/icons-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCollectionActions, useCollections } from "@/hooks/use-collections";
import type { CollectionItem } from "@/lib/types";

interface MoveItemDialogProps {
  item: CollectionItem | null;
  onClose: () => void;
}

export function MoveItemDialog({ item, onClose }: MoveItemDialogProps) {
  const { collections } = useCollections();
  const { moveItem } = useCollectionActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) setError(null);
  }, [item]);

  const move = async (collectionId: string | null) => {
    if (!item) return;
    if (collectionId === item.collectionId) {
      onClose();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await moveItem(item.id, collectionId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move the item");
    } finally {
      setBusy(false);
    }
  };

  const options = [{ id: null, name: "Unsorted" }, ...collections];

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Move to</DialogTitle>
        </DialogHeader>
        <div className="-mx-2 flex max-h-[50dvh] flex-col overflow-y-auto">
          {options.map((option) => (
            <button
              key={option.id ?? "unsorted"}
              type="button"
              disabled={busy}
              onClick={() => move(option.id)}
              className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm text-ink hover:bg-surface-hi disabled:opacity-50"
            >
              <span className="min-w-0 flex-1 truncate">{option.name}</span>
              {item?.collectionId === option.id && (
                <IconCheck size={16} className="flex-none text-ink-3" />
              )}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-500">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

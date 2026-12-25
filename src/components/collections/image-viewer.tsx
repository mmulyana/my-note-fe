import { useEffect } from "react";
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { itemRatio, morphStyle } from "@/lib/collection";
import type { CollectionItem } from "@/lib/types";
import { assetUrl } from "@/lib/urls";
import { cn } from "@/lib/utils";

const CONTROL =
  "absolute grid size-10 cursor-pointer place-items-center rounded-full bg-black/50 text-white outline-none hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white";

interface ImageViewerProps {
  images: CollectionItem[];
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
}

export function ImageViewer({ images, openId, onOpenIdChange }: ImageViewerProps) {
  const index = images.findIndex((image) => image.id === openId);
  const image = images[index];
  const prevId = images[index - 1]?.id;
  const nextId = images[index + 1]?.id;
  const open = Boolean(image);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && prevId) onOpenIdChange(prevId);
      if (e.key === "ArrowRight" && nextId) onOpenIdChange(nextId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, prevId, nextId, onOpenIdChange]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onOpenIdChange(null)}>
      <DialogContent
        showClose={false}
        aria-describedby={undefined}
        onClick={(e) => {
          if (e.target === e.currentTarget) onOpenIdChange(null);
        }}
        className="h-dvh w-screen max-w-none items-center justify-center animate-none! rounded-none border-0 bg-black/80 p-4 shadow-none"
      >
        <DialogTitle className="sr-only">Image</DialogTitle>
        {image && (
          <img
            key={image.id}
            src={assetUrl(image.path || image.image)}
            alt=""
            referrerPolicy="no-referrer"
            // note: ukuran dan thumbnail dipasang sebelum gambar penuh termuat, karena view transition butuh kotak yang sudah jadi
            style={{
              aspectRatio: itemRatio(image),
              width: `min(100%, calc((100dvh - 2rem) * ${itemRatio(image)})${image.width > 0 ? `, ${image.width}px` : ""})`,
              backgroundImage: image.thumbPath
                ? `url("${assetUrl(image.thumbPath)}")`
                : undefined,
              ...morphStyle(image),
            }}
            className="rounded-lg bg-cover object-contain"
          />
        )}
        <DialogClose
          aria-label="Close"
          className={cn(CONTROL, "top-[calc(1rem+env(safe-area-inset-top))] right-4")}
        >
          <IconX size={20} />
        </DialogClose>
        {prevId && (
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => onOpenIdChange(prevId)}
            className={cn(CONTROL, "top-1/2 left-4 -translate-y-1/2")}
          >
            <IconChevronLeft size={20} />
          </button>
        )}
        {nextId && (
          <button
            type="button"
            aria-label="Next image"
            onClick={() => onOpenIdChange(nextId)}
            className={cn(CONTROL, "top-1/2 right-4 -translate-y-1/2")}
          >
            <IconChevronRight size={20} />
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}

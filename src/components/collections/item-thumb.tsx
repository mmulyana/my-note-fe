import { useState } from "react";
import { IconLink } from "@tabler/icons-react";
import type { CollectionItem } from "@/lib/types";
import { assetUrl } from "@/lib/urls";

export function Favicon({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <IconLink size={14} className="flex-none text-ink-3" />;
  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-3.5 flex-none rounded-[3px]"
    />
  );
}

interface ItemThumbProps {
  item: CollectionItem;
  onRatio?: (ratio: number) => void;
  fallbackRatio?: number;
}

export function ItemThumb({ item, onRatio, fallbackRatio }: ItemThumbProps) {
  const [failed, setFailed] = useState(false);
  const src = item.type === "image" ? assetUrl(item.thumbPath || item.path || item.image) : item.image;

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={item.title}
        loading="lazy"
        draggable={false}
        // note: sebagian situs menolak hotlink kalau referrer terkirim
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          if (naturalWidth > 0 && naturalHeight > 0) onRatio?.(naturalWidth / naturalHeight);
        }}
        onError={() => {
          setFailed(true);
          if (fallbackRatio) onRatio?.(fallbackRatio);
        }}
        className="size-full object-cover"
      />
    );
  }

  return (
    <div className="flex size-full flex-col bg-surface text-left">
      <div className="flex items-center gap-1.5 bg-surface-hi px-2.5 py-2 text-[11px] text-ink-3">
        <Favicon src={item.favicon} />
        <span className="truncate">{item.siteName || "Image"}</span>
      </div>
      <p className="line-clamp-4 px-2.5 py-2 text-[13px] leading-snug wrap-anywhere text-ink">
        {item.title || "Preview unavailable"}
      </p>
    </div>
  );
}

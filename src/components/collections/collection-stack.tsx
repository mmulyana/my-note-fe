import { useState } from "react";
import { Link, useViewTransitionState } from "react-router-dom";
import { IconPhoto } from "@tabler/icons-react";
import { ItemThumb } from "@/components/collections/item-thumb";
import { knownRatio, morphStyle, rememberRatio } from "@/lib/collection";
import type { CollectionItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const BOX_RATIO = 6 / 5;
const CARD_RATIO = 0.8;
const PEEK = 14;

// note: hanya gambar yang sangat panjang atau sangat lebar yang dipotong, supaya kartunya tidak menjadi garis tipis
const clampRatio = (ratio: number) => Math.min(2.5, Math.max(0.45, ratio));

// note: semua ukuran dalam persen lebar kotak, jadi batas tinggi diubah dulu ke satuan lebar
function fitWidth(ratio: number, maxWidth: number, maxHeight: number) {
  return Math.min(maxWidth, (maxHeight / BOX_RATIO) * ratio);
}

interface CollectionStackProps {
  to: string;
  name: string;
  count: number;
  previews: CollectionItem[];
}

export function CollectionStack({ to, name, count, previews }: CollectionStackProps) {
  const [, setMeasured] = useState<Record<string, number>>({});
  // note: nama transisi hanya dipasang di tumpukan yang sedang dibuka, supaya kartu lain tidak ikut melayang
  const morphing = useViewTransitionState(to);
  const [front, left, right] = previews;

  const ratioOf = (item?: CollectionItem) =>
    clampRatio((item && knownRatio(item)) || CARD_RATIO);
  const onRatio = (item: CollectionItem) => (ratio: number) => {
    rememberRatio(item, ratio);
    setMeasured((prev) => (prev[item.id] === ratio ? prev : { ...prev, [item.id]: ratio }));
  };

  const frontWidth = fitWidth(ratioOf(front), left ? 70 : 92, 96);
  const side = (item?: CollectionItem) => {
    if (!item) return { width: 0, peek: 0 };
    const width = fitWidth(ratioOf(item), 58, 78);
    return { width, peek: Math.min(PEEK, width * 0.45) };
  };
  const leftSide = side(left);
  const rightSide = side(right);
  const frontLeft = 50 - frontWidth / 2 + (leftSide.peek - rightSide.peek) / 2;

  const cards = [
    left && {
      item: left,
      x: frontLeft - leftSide.peek,
      width: leftSide.width,
      className: "-rotate-4 motion-safe:group-hover:-translate-x-1 motion-safe:group-hover:-rotate-7",
    },
    right && {
      item: right,
      x: frontLeft + frontWidth + rightSide.peek - rightSide.width,
      width: rightSide.width,
      className: "rotate-4 motion-safe:group-hover:translate-x-1 motion-safe:group-hover:rotate-7",
    },
    front && { item: front, x: frontLeft, width: frontWidth, className: "shadow-card" },
  ].filter((card) => card !== undefined);

  return (
    <Link
      to={to}
      viewTransition
      draggable={false}
      className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
    >
      <div className="relative w-full" style={{ aspectRatio: BOX_RATIO }}>
        {cards.map(({ item, x, width, className }) => (
          <div
            key={item.id}
            style={{
              left: `${x}%`,
              width: `${width}%`,
              aspectRatio: ratioOf(item),
              ...(morphing && morphStyle(item)),
            }}
            className={cn(
              "absolute top-1/2 -translate-y-1/2 overflow-hidden rounded-xl border-2 border-surface bg-surface transition-[translate,rotate] duration-200",
              className,
            )}
          >
            <ItemThumb item={item} onRatio={onRatio(item)} fallbackRatio={CARD_RATIO} />
          </div>
        ))}
        {!front && (
          <div className="absolute inset-y-[2%] left-1/2 grid w-[60%] -translate-x-1/2 place-items-center rounded-xl border border-dashed border-line-2 text-ink-3">
            <IconPhoto size={26} />
          </div>
        )}
      </div>
      <div className="mt-2.5 flex items-center gap-2 px-1">
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{name}</span>
        <span className="rounded-md bg-surface-hi px-1.5 py-0.5 text-xs text-ink-2 tabular-nums">
          {count}
        </span>
      </div>
    </Link>
  );
}

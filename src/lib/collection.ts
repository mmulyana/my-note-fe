import type { CSSProperties } from "react";
import type { CollectionItem } from "@/lib/types";

const DEFAULT_RATIO = 1.6;

// note: gambar dari URL luar dan preview link tidak punya ukuran di server; rasio hasil muat disimpan lintas halaman supaya ukurannya sudah benar saat view transition mengambil snapshot
const measuredRatios = new Map<string, number>();

export function rememberRatio(item: CollectionItem, ratio: number) {
  measuredRatios.set(item.id, ratio);
}

export function knownRatio(item: CollectionItem): number | null {
  if (item.width > 0 && item.height > 0) return item.width / item.height;
  return measuredRatios.get(item.id) ?? null;
}

export function itemRatio(item: CollectionItem): number {
  return knownRatio(item) ?? DEFAULT_RATIO;
}

export function morphStyle(item: CollectionItem): CSSProperties {
  return {
    // note: id item dari note mengandung ":" yang tidak sah sebagai nama CSS
    viewTransitionName: `collection-item-${item.id.replace(/[^\w-]/g, "_")}`,
    viewTransitionClass: "collection-item",
  };
}

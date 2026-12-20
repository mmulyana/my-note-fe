import type { JSONContent } from "@tiptap/react";
import type { BlockDiff, BlockPayload, BlockRow } from "@/lib/types";
import { newId } from "@/lib/utils";

export const BLOCK_ID_ATTR = "blockId";

// note: blockId hanya milik node top-level, tapi attr-nya terdaftar di semua tipe block; salinan di node bersarang tidak perlu ikut tersimpan
function stripNested(nodes: JSONContent[]): JSONContent[] {
  return nodes.map((node) => {
    let next = node;
    if (node.attrs && BLOCK_ID_ATTR in node.attrs) {
      const attrs = { ...node.attrs };
      delete attrs[BLOCK_ID_ATTR];
      next = { ...node, attrs };
    }
    if (next.content) next = { ...next, content: stripNested(next.content) };
    return next;
  });
}

export function toBlock(node: JSONContent): BlockPayload {
  const { [BLOCK_ID_ATTR]: rawId, ...attrs } = node.attrs ?? {};
  // note: atribut null dibuang, default schema mengembalikannya saat dimuat; JSON di DB jadi lebih kecil
  const attributes = Object.fromEntries(
    Object.entries(attrs).filter(([, value]) => value != null),
  );
  return {
    id: typeof rawId === "string" && rawId ? rawId : newId(),
    type: node.type ?? "paragraph",
    attributes,
    content: stripNested(node.content ?? []),
  };
}

export function fromBlock(row: BlockRow): JSONContent {
  const node: JSONContent = {
    type: row.type,
    attrs: { ...row.attributes, [BLOCK_ID_ATTR]: row.id },
  };
  if (row.content.length > 0) node.content = row.content;
  return node;
}

export function assembleDoc(rows: BlockRow[]): JSONContent | null {
  if (rows.length === 0) return null;
  return { type: "doc", content: rows.map(fromBlock) };
}

export function extractBlocks(doc: JSONContent): BlockPayload[] {
  return (doc.content ?? []).map(toBlock);
}

// note: hash disimpan, bukan isi block, supaya baseline tidak menggandakan dokumen di memori
export interface BlockSnapshot {
  id: string;
  hash: string;
}

const hashOf = (b: BlockPayload) =>
  JSON.stringify([b.type, b.attributes, b.content]);

export function snapshotOf(
  blocks: BlockPayload[],
  only?: Set<string>,
): BlockSnapshot[] {
  return blocks
    .filter((b) => !only || only.has(b.id))
    .map((b) => ({ id: b.id, hash: hashOf(b) }));
}

function longestIncreasing(seq: number[]): Set<number> {
  const tails: number[] = [];
  const back: number[] = new Array(seq.length).fill(-1);
  for (let i = 0; i < seq.length; i++) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (seq[tails[mid]] < seq[i]) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) back[i] = tails[lo - 1];
    tails[lo] = i;
  }
  const keep = new Set<number>();
  for (let k = tails.length ? tails[tails.length - 1] : -1; k >= 0; k = back[k]) {
    keep.add(k);
  }
  return keep;
}

export function diffBlocks(
  prev: BlockSnapshot[],
  next: BlockPayload[],
): { diff: BlockDiff; snapshot: BlockSnapshot[] } {
  const prevIndex = new Map(prev.map((b, i) => [b.id, i]));
  const prevHash = new Map(prev.map((b) => [b.id, b.hash]));
  const nextIds = new Set(next.map((b) => b.id));

  const survivors = next.filter((b) => prevIndex.has(b.id));
  const stay = longestIncreasing(survivors.map((b) => prevIndex.get(b.id)!));
  const stayIds = new Set(
    survivors.filter((_, i) => stay.has(i)).map((b) => b.id),
  );

  const added: BlockPayload[] = [];
  const updated: BlockPayload[] = [];
  const snapshot: BlockSnapshot[] = [];

  next.forEach((block, i) => {
    const hash = hashOf(block);
    snapshot.push({ id: block.id, hash });
    if (!prevIndex.has(block.id) || !stayIds.has(block.id)) {
      added.push({ ...block, afterId: i === 0 ? "" : next[i - 1].id });
    } else if (prevHash.get(block.id) !== hash) {
      updated.push(block);
    }
  });

  const removed = prev.filter((b) => !nextIds.has(b.id)).map((b) => b.id);
  return { diff: { added, updated, removed }, snapshot };
}

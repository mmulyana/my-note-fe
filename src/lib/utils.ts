import { type JSONContent } from "@tiptap/react";
import { formatDistanceToNow } from "date-fns";
import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type {
  DocItem,
  FolderWithNotes,
  NoteListFields,
  Notes,
  AttachmentDiff,
  AttachmentPayload,
  LinkDiff,
  LinkField,
  LinkPayload,
  TodoDiff,
  TodoField,
  TodoPayload,
  TodoPriority,
  UpdatedLink,
  UpdatedTodo,
} from "@/lib/types";
import { ALPHABET, MAX_BLOCKS, MAX_CHARS } from "./constants";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      shadow: ["card", "card-lg"],
      radius: ["check"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toDocItem(n: Notes): DocItem {
  return {
    id: n.id,
    parentId: n.parentId ?? null,
    childCount: n.childCount ?? 0,
    title: n.title,
    content: "",
    preview: n.preview,
    cover: n.cover || undefined,
    coverStyle: n.coverStyle,
    todoSummary: n.todoSummary,
    todos: n.todos,
    labels: n.labels ?? [],
    updatedAt: new Date(n.updatedAt).getTime(),
    folder: n.folder,
    secret: n.secret,
    archived: n.archived,
  };
}

export function extractTodos(doc: JSONContent): TodoPayload[] {
  const todos: TodoPayload[] = [];

  const walk = (node?: JSONContent) => {
    if (!node) return;
    if (node.type === "taskItem") {
      const attrs = node.attrs ?? {};
      todos.push({
        id: typeof attrs.id === "string" ? attrs.id : "",
        checked: Boolean(attrs.checked),
        text: ownText(node),
        deadline: attrs.deadline ?? null,
        today: attrs.today ?? null,
        priority: normalizePriority(attrs.priority),
        tags: normalizeTags(attrs.tags),
      });
    }
    node.content?.forEach(walk);
  };

  walk(doc);
  return todos;
}

function normalizeTags(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((t): t is string => typeof t === "string")
    : [];
}

function normalizePriority(value: unknown): TodoPriority {
  return value === "low" || value === "medium" || value === "high" ? value : "";
}

function ownText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (!node.content) return "";
  return node.content
    .filter((child) => child.type !== "taskList")
    .map(ownText)
    .join("");
}

const FIELDS: TodoField[] = [
  "checked",
  "text",
  "deadline",
  "priority",
  "today",
  "tags",
];

function sameValue(field: TodoField, a: TodoPayload, b: TodoPayload): boolean {
  if (field === "tags") {
    return a.tags.length === b.tags.length && a.tags.every((t, i) => t === b.tags[i]);
  }
  return a[field] === b[field];
}

export function diffTodos(prev: TodoPayload[], next: TodoPayload[]): TodoDiff {
  const prevById = new Map(prev.map((t) => [t.id, t]));
  const nextById = new Map(next.map((t) => [t.id, t]));

  const added: TodoPayload[] = [];
  const updated: UpdatedTodo[] = [];
  let unchanged = 0;

  for (const todo of next) {
    const before = prevById.get(todo.id);
    if (!before) {
      added.push(todo);
      continue;
    }
    const changedFields = FIELDS.filter((f) => !sameValue(f, before, todo));
    if (changedFields.length > 0) {
      updated.push({ id: todo.id, before, after: todo, changedFields });
    } else {
      unchanged++;
    }
  }

  const removed = prev.filter((t) => !nextById.has(t.id));

  return { added, updated, removed, unchanged };
}

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

export function extractLinks(doc: JSONContent): LinkPayload[] {
  const links: LinkPayload[] = [];
  // note: a copied card carries its source id. First occurrence wins so the
  // diff never sends two rows for one id; the paste handler re-mints the
  // duplicate, so this only covers the gap before that transaction lands.
  const seen = new Set<string>();

  const walk = (node?: JSONContent) => {
    if (!node) return;
    if (node.type === "linkCard") {
      const attrs = node.attrs ?? {};
      const id = str(attrs.id);
      const url = str(attrs.url);
      // a card still resolving has no metadata worth persisting yet
      if (id && url && !seen.has(id)) {
        seen.add(id);
        links.push({
          id,
          url,
          title: str(attrs.title),
          description: str(attrs.description),
          image: str(attrs.image),
          favicon: str(attrs.favicon),
          siteName: str(attrs.siteName),
        });
      }
    }
    node.content?.forEach(walk);
  };

  walk(doc);
  return links;
}

const LINK_FIELDS: LinkField[] = [
  "url",
  "title",
  "description",
  "image",
  "favicon",
  "siteName",
];

export function diffLinks(prev: LinkPayload[], next: LinkPayload[]): LinkDiff {
  const prevById = new Map(prev.map((l) => [l.id, l]));
  const nextById = new Map(next.map((l) => [l.id, l]));

  const added: LinkPayload[] = [];
  const updated: UpdatedLink[] = [];
  let unchanged = 0;

  for (const link of next) {
    const before = prevById.get(link.id);
    if (!before) {
      added.push(link);
      continue;
    }
    const changedFields = LINK_FIELDS.filter((f) => before[f] !== link[f]);
    if (changedFields.length > 0) {
      updated.push({ id: link.id, before, after: link, changedFields });
    } else {
      unchanged++;
    }
  }

  const removed = prev.filter((l) => !nextById.has(l.id));

  return { added, updated, removed, unchanged };
}

export function extractAttachments(doc: JSONContent): AttachmentPayload[] {
  const found: AttachmentPayload[] = [];
  const seen = new Set<string>();
  const num = (value: unknown) => (typeof value === "number" ? value : 0);

  const walk = (node?: JSONContent) => {
    if (!node) return;
    if (node.type === "image") {
      const attrs = node.attrs ?? {};
      const id = str(attrs.attachmentId);
      const path = str(attrs.attachmentPath);
      // note: an image from a URL has no attachment id, so it never lands here
      if (id && path && !seen.has(id)) {
        seen.add(id);
        found.push({
          id,
          path,
          thumbPath: str(attrs.thumbPath),
          mime: str(attrs.mime),
          size: num(attrs.size),
          width: num(attrs.naturalWidth),
          height: num(attrs.naturalHeight),
        });
      }
    }
    node.content?.forEach(walk);
  };

  walk(doc);
  return found;
}

export function extractCoverId(doc: JSONContent): string | null {
  let cover: string | null = null;
  const walk = (node?: JSONContent) => {
    if (!node || cover) return;
    if (node.type === "image" && node.attrs?.isCover) {
      cover = str(node.attrs.attachmentId) || null;
    }
    node.content?.forEach(walk);
  };
  walk(doc);
  return cover;
}

// note: the thumbnail image of the doc plus a title guess (first non-empty block) for previews
export function extractCover(
  doc: JSONContent,
): { thumbPath: string; title: string } | null {
  let thumbPath = "";
  const walk = (node?: JSONContent) => {
    if (!node || thumbPath) return;
    if (node.type === "image" && node.attrs?.isCover) {
      thumbPath = str(node.attrs.thumbPath);
    }
    node.content?.forEach(walk);
  };
  walk(doc);
  if (!thumbPath) return null;

  const textOf = (node: JSONContent): string =>
    node.text ?? (node.content ?? []).map(textOf).join("");
  const title =
    (doc.content ?? []).map(textOf).find((t) => t.trim().length > 0) ?? "";
  return { thumbPath, title: title.trim() };
}

export function diffAttachments(
  prev: AttachmentPayload[],
  next: AttachmentPayload[],
): AttachmentDiff {
  const prevIds = new Set(prev.map((a) => a.id));
  const nextIds = new Set(next.map((a) => a.id));
  return {
    added: next.filter((a) => !prevIds.has(a.id)),
    removed: prev.filter((a) => !nextIds.has(a.id)),
  };
}

export function extractLabels(doc: JSONContent): string[] {
  const names: string[] = [];
  const seen = new Set<string>();

  const add = (run: string) => {
    const match = /^#([\p{L}\p{N}_-]{1,32})$/u.exec(run);
    if (!match) return;
    const name = match[1];
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    names.push(name);
  };

  const walk = (node?: JSONContent) => {
    if (!node?.content) return;
    let run = "";
    for (const child of node.content) {
      if (
        child.type === "text" &&
        child.marks?.some((m) => m.type === "labelTag")
      ) {
        run += str(child.text);
        continue;
      }
      if (run) add(run);
      run = "";
      walk(child);
    }
    if (run) add(run);
  };

  walk(doc);
  return names;
}

const NESTED_TASK_LIST = ':scope > div > ul[data-type="taskList"], :scope > ul[data-type="taskList"]';

// note: preview harus datar karena server mem-patch-nya dengan regex yang tidak bisa menangani <li> bersarang
function takeFlatItems(list: Element, depth: number): Element[] {
  const out: Element[] = [];
  for (const li of Array.from(list.children)) {
    if (li.tagName !== "LI") continue;
    if (depth > 0) li.setAttribute("data-depth", String(depth));
    out.push(li);
    const nested = li.querySelector(NESTED_TASK_LIST);
    if (!nested) continue;
    nested.remove();
    out.push(...takeFlatItems(nested, depth + 1));
  }
  return out;
}

function flattenTaskLists(root: Element) {
  root.querySelectorAll(':scope > ul[data-type="taskList"]').forEach((list) => {
    const items = takeFlatItems(list, 0);
    list.replaceChildren(...items);
  });
}

export function deriveListFields(
  html: string,
  {
    maxChars = MAX_CHARS,
    maxBlocks = MAX_BLOCKS,
  }: { maxChars?: number; maxBlocks?: number } = {},
): NoteListFields {
  const el = new DOMParser().parseFromString(html, "text/html");

  flattenTaskLists(el.body);

  const blocks: string[] = [];
  let chars = 0;
  for (const block of Array.from(el.body.children)) {
    if (/^H[1-6]$/.test(block.tagName) && !block.textContent?.trim()) continue;
    blocks.push(block.outerHTML);
    chars += (block.textContent ?? "").length;
    if (blocks.length >= maxBlocks || chars >= maxChars) break;
  }

  // todo counts
  const items = el.querySelectorAll('[data-type="taskItem"]');
  let done = 0;
  items.forEach((li) => {
    if (li.getAttribute("data-checked") === "true") done++;
  });

  return {
    preview: blocks.join(""),
    todoSummary: { total: items.length, done },
  };
}

export function newId(size = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  let id = "";
  for (let i = 0; i < size; i++) id += ALPHABET[bytes[i] & 63];
  return id;
}

// note: compact age for card chips: now, 5m, 3h, 2d, 1w, then a short date
export function relativeShort(ms: number): string {
  const seconds = Math.max(0, (Date.now() - ms) / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  if (days < 35) return `${Math.floor(days / 7)}w`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function relative(ms: number): string {
  try {
    return formatDistanceToNow(new Date(ms), { addSuffix: true });
  } catch {
    return "";
  }
}

export function buildQuery(
  baseUrl: string,
  params: Record<string, string | number | boolean | undefined | null | any>,
) {
  const query = Object.entries(params)
    .filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    )
    .flatMap(([key, value]) => {
      if (Array.isArray(value)) {
        return value
          .filter((val) => val !== undefined && val !== null && val !== "")
          .map((val) => `${key}[]=${encodeURIComponent(String(val))}`);
      }
      return `${key}=${encodeURIComponent(String(value))}`;
    })
    .join("&");

  return query ? `${baseUrl}?${query}` : baseUrl;
}

export function folderNoteCount(folder: FolderWithNotes): number {
  return folder.totalNotes ?? folder.notes?.length ?? 0;
}

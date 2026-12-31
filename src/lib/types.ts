import type { JSONContent } from "@tiptap/react";

export type NoteTodoItem = {
  id: string;
  parentId?: string | null;
  position?: number;
  text: string;
  checked: boolean;
  deadline: string | null;
  today: string | null;
  priority: TodoPriority;
  tags?: string[];
};

export type NoteRef = { id: string; title: string };

export type TodoListItem = NoteTodoItem & {
  noteId: string | null;
  note?: { id: string; title: string; secret: boolean; total: number; done: number };
  childCount?: number;
  childDone?: number;
  groupKey?: string;
  groupTotal?: number;
};

export interface IApiPaged<T> extends IApi<T> {
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export type Notes = {
  id: string;
  parentId?: string | null;
  childCount?: number;
  title: string;
  preview: string;
  cover?: NoteCoverImage | null;
  coverStyle?: CoverStyle;
  todoSummary: { total: number; done: number };
  todos?: NoteTodoItem[];
  labels: { id: string; name: string }[];
  updatedAt: string;
  folder?: { id: string; name: string; color: string; secret: boolean } | null;
  pinned?: boolean;
  secret?: boolean;
  archived?: boolean;
};

export type Folder = {
  id: string;
  name: string;
  color?: string;
  secret?: boolean;
  pinned?: boolean;
  isolated?: boolean;
};

export type FolderNotePreview = {
  title: string | null;
  text?: string;
  preview?: string;
};

export type FolderWithNotes = Folder & {
  createdAt?: string;
  updatedAt?: string;
  notes: FolderNotePreview[];
  totalNotes?: number;
};

export type GridView = "grid-view" | "rows-view";
export type Theme = "dark" | "light" | "system";

export type Counts = {
  notes: number;
  todos: number;
  labels: number;
  archive: number;
  folders: Record<string, number>;
};

export interface IApi<T = void> {
  data: T;
  message: string;
}

export interface AuthData {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  email?: string;
  isGuest?: boolean;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  email: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface ProfileResponse {
  id: string;
  email: string | null;
  username: string | null;
  photo: string | null;
  isGuest: boolean;
  isAdmin?: boolean;
}

export interface Todo {
  id: string;
  noteId: string;
  parentId?: string | null;
  position?: number;
  text: string;
  checked: boolean;
  deadline: string | null; // "2026-06-26";
  today: string | null;
  priority: TodoPriority;
  createdAt: string;
  updatedAt: string;
}

export interface TodoDateGroup {
  date: string; // "2026-09-14"
  todos: Todo[];
}

export type NoteListFields = {
  preview: string;
  todoSummary: { total: number; done: number };
};

export type TodoPriority = "" | "low" | "medium" | "high";

export interface TodoPayload {
  id: string;
  checked: boolean;
  text: string;
  deadline: string | null; // ISO "YYYY-MM-DD"
  today: string | null; // ISO "YYYY-MM-DD"
  priority: TodoPriority;
  tags: string[];
}

export type TodoField =
  | "checked"
  | "text"
  | "deadline"
  | "priority"
  | "today"
  | "tags";

export interface UpdatedTodo {
  id: string;
  before: TodoPayload;
  after: TodoPayload;
  changedFields: TodoField[];
}

export interface TodoDiff {
  added: TodoPayload[];
  updated: UpdatedTodo[];
  removed: TodoPayload[];
  unchanged: number;
}

// link cards carry the OG metadata inline so a saved note renders without a
// round trip; the server keeps its own copy so links stay queryable per user.
export interface LinkPayload {
  id: string;
  url: string;
  title: string;
  description: string;
  image: string;
  favicon: string;
  siteName: string;
}

// the fields the server knows how to update; `id` is the key, never a field
export type LinkField = Exclude<keyof LinkPayload, "id">;

export interface UpdatedLink {
  id: string;
  before: LinkPayload;
  after: LinkPayload;
  changedFields: LinkField[];
}

export interface LinkDiff {
  added: LinkPayload[];
  updated: UpdatedLink[];
  removed: LinkPayload[];
  unchanged: number;
}

export interface AttachmentPayload {
  id: string;
  path: string;
  thumbPath: string;
  mime: string;
  size: number;
  width: number;
  height: number;
}

export interface AttachmentDiff {
  added: AttachmentPayload[];
  removed: AttachmentPayload[];
}

export type LinkPreview = Omit<LinkPayload, "id">;

export type CoverStyle = "full" | "banner" | "overlay";

export interface NoteCoverImage {
  path: string;
  thumbPath: string;
  position: number;
}

export interface NoteFlags {
  cover?: NoteCoverImage | null;
  coverStyle?: CoverStyle;
  archived?: boolean;
  pinned?: boolean;
  secret?: boolean;
}

export interface BlockPayload {
  id: string;
  type: string;
  attributes: Record<string, unknown>;
  content: JSONContent[];
  afterId?: string;
}

export interface BlockRow extends BlockPayload {
  position: number;
}

export interface BlockDiff {
  added: BlockPayload[];
  updated: BlockPayload[];
  removed: string[];
}

export interface DocumentPayload {
  blockDiff: BlockDiff;
  preview: string;
  todos: TodoPayload[];
  todoDiff?: TodoDiff;
  links: LinkPayload[];
  linkDiff?: LinkDiff;
  attachments: AttachmentPayload[];
  attachmentDiff?: AttachmentDiff;
  labels: string[];
}

export interface DocItem {
  id: string;
  parentId?: string | null;
  parent?: NoteRef | null;
  children?: DocItem[];
  childCount?: number;
  title?: string;
  content: string;
  contentJson?: JSONContent | null;
  contentVersion?: number;
  blockIds?: string[];
  blocksCursor?: number | null;
  preview: string;
  cover?: NoteCoverImage | null;
  coverStyle?: CoverStyle;
  todoSummary: { total: number; done: number };
  todos?: NoteTodoItem[];
  labels: { id: string; name: string }[];
  folderId?: string | null;
  folder?: { id: string; name: string; color: string; secret: boolean } | null;
  updatedAt: number;
  secret?: boolean;
  pinned?: boolean;
  archived?: boolean;
}

export type FeedbackType = "report" | "feature_request" | "feedback";

export interface FeedbackPayload {
  type: FeedbackType;
  title: string;
  description: string;
  customFields?: { rating?: number };
}

export interface FeedbackResponse {
  id: string;
  type: FeedbackType;
  title: string;
  status: string;
  createdAt: string;
}

export type ReleaseTag = "new" | "improved" | "fixed";

export interface Release {
  id: string;
  version: string;
  title: string;
  tag: ReleaseTag;
  summary: string;
  content: string;
  image: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReleasesUnread {
  count: number;
  lastSeenAt: string | null;
}

export interface NoteDetail {
  id: string;
  parentId?: string | null;
  parent?: NoteRef | null;
  children?: Notes[];
  title: string;
  content: string;
  contentJson?: JSONContent | null;
  contentVersion?: number;
  blocks?: BlockRow[];
  hasMore?: boolean;
  todos: unknown[];
  labels: { id: string; userId: string; name: string }[];
  folderId?: string | null;
  createdAt: string;
  updatedAt: string;
  folder?: { id: string; name: string; color: string; secret: boolean } | null;
  secret?: boolean;
  pinned?: boolean;
  archived?: boolean;
  cover?: NoteCoverImage | null;
  coverStyle?: CoverStyle;
}

export interface BlocksPage {
  blocks: BlockRow[];
  hasMore: boolean;
  nextCursor: number | null;
}

export type CollectionItemType = "image" | "link";

export type CollectionItem = {
  id: string;
  collectionId?: string | null;
  noteId?: string;
  type: CollectionItemType;
  url: string;
  title: string;
  description: string;
  image: string;
  favicon: string;
  siteName: string;
  path: string;
  thumbPath: string;
  width: number;
  height: number;
  createdAt: string;
};

export type Collection = {
  id: string;
  name: string;
  count: number;
  previews: CollectionItem[];
};

export type CollectionList = {
  collections: Collection[];
  unsorted: { count: number; previews: CollectionItem[] };
  notes: { id: string; title: string; count: number; previews: CollectionItem[] }[];
};

export const urls = {
  Notes: "/notes",
  NotesCounts: "/notes/counts",
  Note: (id: string) => `/notes/${id}`,
  NoteWithBlocks: (id: string) => `/notes/${id}?blocks=1`,
  NoteBlocks: (id: string, after: number, limit: number) =>
    `/notes/${id}/blocks?after=${after}&limit=${limit}`,
  NotePosition: (id: string) => `/notes/${id}/position`,
  NoteFlags: (id: string) => `/notes/${id}/flags`,
  NotesFolder: "/notes/folder",
  NoteParent: (id: string) => `/notes/${id}/parent`,
  Templates: "/templates",
  Template: (id: string) => `/templates/${id}`,
  TemplateNotes: (id: string) => `/templates/${id}/notes`,
  Todos: "/todos",
  TodoTags: "/todos/tags",
  TodosGroupedByDate: (from: string, to: string, tz: string) =>
    `/todos/group/created?from=${from}&to=${to}&tz=${encodeURIComponent(tz)}`,
  Todo: (id: string) => `/todos/${id}`,
  Labels: "/labels",
  Links: "/links",
  LinkPreview: (url: string) => `/links/preview?url=${encodeURIComponent(url)}`,
  Collections: "/collections",
  Collection: (id: string) => `/collections/${id}`,
  CollectionItems: "/collection-items",
  CollectionItem: (id: string) => `/collection-items/${id}`,
  Login: "/auth/login",
  Register: "/auth/register",
  Guest: "/auth/guest",
  UpgradeGuest: "/auth/guest/upgrade",
  RefreshToken: "/auth/refresh",
  Logout: "/auth/logout",
  Me: "/auth/me",
  Folder: "/folders",
  FolderWithNotes: "/folders/with-notes",
  FolderById: (id: string) => `/folders/${id}`,
  Uploads: "/uploads",
  Profile: "/me",
  ChangePassword: "/me/password",
  Feedback: "/feedback",
  Releases: "/releases?limit=30",
  ReleasesUnread: "/releases/unread",
  ReleasesSeen: "/releases/seen",
  AiStream: "/ai/stream",
  AiUsage: "/ai/usage",
};

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? "/api").replace(
  /\/api\/?$/,
  "",
);

export function assetUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//.test(path)) return path;
  return `${API_ORIGIN}${path}`;
}

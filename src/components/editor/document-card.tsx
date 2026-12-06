import { IconLock, IconPinFilled } from "@tabler/icons-react";
import { FolderIcon } from "@/components/icons";
import { TodoProgress } from "@/components/editor/todo-progress";
import { useDocumentActions } from "@/hooks/use-document-actions";
import type { DocItem } from "@/lib/types";
import { NoteCover } from "@/components/editor/note-cover";
import { NoteMeta } from "@/components/editor/note-meta";
import { assetUrl } from "@/lib/urls";
import { highlightPreviewHtml } from "@/lib/prism";
import { cn } from "@/lib/utils";

interface DocumentCardProps {
  doc: DocItem;
  onOpen?: (id: string) => void;
}

export function DocumentCard({ doc, onOpen }: DocumentCardProps) {
  const { openNote } = useDocumentActions();

  const { total, done } = doc.todoSummary;
  const isSecret = doc.folder?.secret || doc.secret;
  const hasChildren = (doc.childCount ?? 0) > 0;

  const hasCover = Boolean(doc.cover);
  // note: overlay is image-only: the picture fills the whole card and carries the title, so folder, text preview and footer step aside
  const isOverlay = hasCover && doc.coverStyle === "overlay";
  const isFull = hasCover && doc.coverStyle === "full";
  // note: banner keeps the real HTML heading from the preview (same look and spacing as the editor); only full and overlay use the plain-text title
  const textTitle = isOverlay || isFull;
  // note: full image shows the plain-text title only, so the HTML preview is dropped
  const hidePreview = isOverlay || isFull;

  const meta = (
    <NoteMeta
      updatedAt={doc.updatedAt}
      pinned={isOverlay && doc.pinned}
      archived={doc.archived}
      isChild={Boolean(doc.parentId)}
      childCount={doc.childCount}
      floating={isOverlay}
    />
  );

  const handleOpen = () => (onOpen ?? openNote)(doc.id);

  return (
    <div className="relative h-full">
      {hasChildren && (
        <div
          aria-hidden
          className="absolute inset-0 -z-10 rotate-[3deg] rounded-[16px] bg-surface-hi shadow-[0_1px_3px_rgb(0_0_0/0.15)]"
        />
      )}
      <article
        className={cn(
          "group relative flex flex-col cursor-pointer rounded-[16px] bg-surface text-ink overflow-hidden outline-none shadow-[0_1px_3px_rgb(0_0_0/0.06)] transition-shadow duration-200 hover:shadow-[0_2px_8px_rgb(0_0_0/0.1)] focus-visible:ring-2 focus-visible:ring-brand",
          isOverlay && "min-h-48",
        )}
        tabIndex={0}
        onClick={handleOpen}
        onKeyDown={(e) => e.key === "Enter" && handleOpen()}
      >
      {isSecret && (
        <div className="absolute inset-0 z-10 flex items-center justify-center backdrop-blur-md bg-black/5 pointer-events-none">
          <IconLock size={22} className="text-gray-500" />
        </div>
      )}

      {!isOverlay && !hasCover && !doc.folder && <div className="pt-3" />}
      {!isOverlay && doc.folder && (
        <div
          className={cn(
            "text-xs text-ink-2/50 flex items-center gap-1.5 flex-wrap",
            hasCover
              ? "absolute top-2 left-2 z-5 rounded-[7.5px] bg-surface shadow-sm px-2 py-0.5"
              : "pt-3 px-3",
          )}
        >
          {doc.folder && (
            <span className="text-nowrap inline-flex items-center gap-1 rounded-[8px] text-xs text-ink-2">
              <FolderIcon className="size-3" />
              {doc.folder.name}
            </span>
          )}
        </div>
      )}

      {!isOverlay && doc.pinned && (
        <div
          className={cn(
            "pointer-events-none absolute right-0 top-0 z-5",
            hasCover
              ? "right-2 top-2 rounded-[7.5px] bg-surface px-1.5 py-1 shadow-sm"
              : "bg-linear-to-l from-surface via-surface/90 to-transparent pl-8 pr-3 pt-3 pb-4",
          )}
        >
          <IconPinFilled size={14} className="block text-amber-400" aria-label="Pinned" />
        </div>
      )}

      {doc.cover && (
        <NoteCover
          src={assetUrl(doc.cover) ?? ""}
          title={textTitle ? doc.title : undefined}
          style={doc.coverStyle}
          className={isOverlay ? "absolute inset-0" : undefined}
        />
      )}
      {isOverlay && meta}

      {hidePreview ? null : doc.preview ? (
        <div
          inert={Boolean(isSecret)}
          className={cn(
            "rich-content rich-readonly rich-card-preview flex-1 min-h-0 px-3 pt-1.5 pb-1 overflow-hidden mask-[linear-gradient(to_bottom,black_78%,transparent)] select-none",
            "-mb-3.5",
            isSecret && "pointer-events-none",
          )}
          dangerouslySetInnerHTML={{ __html: highlightPreviewHtml(doc.preview) }}
        />
      ) : (
        <div
          className={cn(
            "flex-1 min-h-0 px-3 pt-1.5 pb-2 text-[13px] italic text-ink-4",
            "-mb-3.5",
          )}
        >
          Empty
        </div>
      )}

      {!isOverlay && (
        <div
          className={cn(
            "relative shrink-0 flex items-center justify-between gap-2 px-3 pb-3 pt-1.5 text-xs text-ink-3 bg-linear-to-b from-transparent via-surface via-60% to-surface",
            // note: full has no preview text, so the title already leaves the gap
            isFull && "pt-0",
          )}
        >
          <div className="flex gap-1 items-center flex-wrap">
            {total > 0 && <TodoProgress done={done} total={total} />}
          </div>
          {meta}
        </div>
      )}

      {/* note: overlay drops the footer, so the todo progress rides on the image, opposite the meta chip */}
      {isOverlay && total > 0 && (
        <div className="absolute top-2 left-2 z-5 rounded-full bg-surface/95 shadow-sm backdrop-blur-sm">
          <TodoProgress done={done} total={total} />
        </div>
      )}
    </article>
    </div>
  );
}

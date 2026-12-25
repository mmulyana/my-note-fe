import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { IconLoader2 } from "@tabler/icons-react";
import { useNoteEditor } from "@/components/editor/session";
import { assetUrl } from "@/lib/urls";
import { cn } from "@/lib/utils";

const actionClass =
  "h-7 cursor-pointer px-2.5 text-[12px] font-medium text-ink-2 outline-none transition-colors hover:bg-surface-hi hover:text-ink focus-visible:bg-surface-hi disabled:cursor-default disabled:opacity-50";

export function CoverHeader({ className }: { className?: string }) {
  const note = useNoteEditor();
  const imgRef = useRef<HTMLImageElement>(null);
  const [draft, setDraft] = useState<number | null>(null);
  const cover = note?.cover;
  if (!note || !cover) return null;

  const repositioning = draft !== null;
  const position = draft ?? cover.position;

  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const img = imgRef.current;
    if (draft === null || !img?.naturalWidth) return;
    e.preventDefault();
    const frame = e.currentTarget;
    const overflow =
      (img.clientWidth / img.naturalWidth) * img.naturalHeight - img.clientHeight;
    if (overflow <= 0) return;
    const startY = e.clientY;
    frame.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const next = draft - ((ev.clientY - startY) / overflow) * 100;
      setDraft(Math.round(Math.min(100, Math.max(0, next))));
    };
    const end = () => {
      frame.removeEventListener("pointermove", move);
      frame.removeEventListener("pointerup", end);
      frame.removeEventListener("pointercancel", end);
    };
    frame.addEventListener("pointermove", move);
    frame.addEventListener("pointerup", end);
    frame.addEventListener("pointercancel", end);
  };

  return (
    <div
      data-note-cover
      className={cn(
        "group/cover relative h-44 overflow-hidden bg-surface-2 max-md:h-36",
        className,
      )}
    >
      <div
        className={cn("h-full", repositioning && "cursor-ns-resize touch-none")}
        onPointerDown={startDrag}
      >
        <img
          ref={imgRef}
          src={assetUrl(cover.path)}
          alt=""
          draggable={false}
          className="block h-full w-full select-none bg-cover object-cover"
          style={{
            objectPosition: `50% ${position}%`,
            // note: thumbnail biasanya sudah ada di cache dari kartu, jadi area cover tidak kosong selama gambar penuh dimuat
            backgroundImage: `url("${cover.src}")`,
            backgroundPosition: `50% ${position}%`,
          }}
        />
      </div>

      {repositioning && (
        <span className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-md bg-black/60 px-2 py-1 text-[11px] text-white">
          Drag image to reposition
        </span>
      )}

      <div
        className={cn(
          "absolute bottom-2.5 right-2.5 flex divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface/95 shadow-sm transition-opacity",
          !repositioning &&
            !note.coverBusy &&
            "md:opacity-0 md:group-hover/cover:opacity-100 md:group-focus-within/cover:opacity-100",
        )}
      >
        {note.coverBusy ? (
          <span className="flex h-7 items-center gap-1.5 px-2.5 text-[12px] text-ink-2">
            <IconLoader2 size={13} className="animate-spin" />
            Uploading
          </span>
        ) : repositioning ? (
          <>
            <button
              type="button"
              className={actionClass}
              onClick={() => {
                setDraft(null);
                if (draft !== cover.position) {
                  note.onCoverChange({
                    path: cover.path,
                    thumbPath: cover.thumbPath,
                    position: draft,
                  });
                }
              }}
            >
              Save position
            </button>
            <button type="button" className={actionClass} onClick={() => setDraft(null)}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <button type="button" className={actionClass} onClick={note.onCoverPick}>
              Change
            </button>
            <button
              type="button"
              className={actionClass}
              onClick={() => setDraft(cover.position)}
            >
              Reposition
            </button>
            <button
              type="button"
              className={actionClass}
              onClick={() => note.onCoverChange(null)}
            >
              Remove
            </button>
          </>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { useAtomValue } from "jotai";
import { IconX } from "@tabler/icons-react";
import { parseLink, useAddItems } from "@/hooks/use-add-items";
import { noteModalOpenAtom } from "@/store/document";

function isEditable(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest("input, textarea") !== null)
  );
}

const dialogOpen = () => document.querySelector('[role="dialog"]') !== null;

export function DropPasteZone({ target }: { target: string }) {
  const { pending, error, clearError, addFiles, addLink } = useAddItems(target);
  const [dragging, setDragging] = useState(false);
  const noteOpen = useAtomValue(noteModalOpenAtom);
  const addRef = useRef({ addFiles, addLink });
  useEffect(() => {
    addRef.current = { addFiles, addLink };
  });

  useEffect(() => {
    if (noteOpen) return;
    const add = (data: DataTransfer) => {
      const files = Array.from(data.files);
      if (files.length > 0) {
        addRef.current.addFiles(files);
        return true;
      }
      const link = parseLink(data.getData("text/uri-list") || data.getData("text/plain"));
      if (link) addRef.current.addLink(link);
      return Boolean(link);
    };

    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData || isEditable(e.target) || dialogOpen()) return;
      if (add(e.clipboardData)) e.preventDefault();
    };

    // note: link dan gambar di halaman ini sendiri juga bisa diseret, dan tanpa penanda ini akan tersimpan sebagai item baru
    let internal = false;
    const onDragStart = () => {
      internal = true;
    };
    const onDragEnd = () => {
      internal = false;
    };
    const accepts = (e: DragEvent) =>
      !internal &&
      !dialogOpen() &&
      Boolean(e.dataTransfer?.types.some((t) => t === "Files" || t === "text/uri-list"));
    const onDragOver = (e: DragEvent) => {
      if (!accepts(e)) return;
      e.preventDefault();
      setDragging(true);
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      setDragging(false);
      if (!accepts(e) || !e.dataTransfer) return;
      e.preventDefault();
      add(e.dataTransfer);
    };

    window.addEventListener("paste", onPaste);
    window.addEventListener("dragstart", onDragStart);
    window.addEventListener("dragend", onDragEnd);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragstart", onDragStart);
      window.removeEventListener("dragend", onDragEnd);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [noteOpen]);

  return (
    <>
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-ink-3 bg-bg/80 text-base font-medium text-ink">
          Drop images or a link here
        </div>
      )}
      {(pending > 0 || error) && (
        <div className="fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-line-2 bg-surface px-4 py-2.5 text-sm text-ink shadow-card-lg max-md:bottom-24">
          {pending > 0 ? (
            <span role="status">
              Saving {pending} {pending === 1 ? "item" : "items"}...
            </span>
          ) : (
            <>
              <span role="alert">{error}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={clearError}
                className="grid size-6 flex-none cursor-pointer place-items-center rounded-md text-ink-3 hover:bg-surface-hi hover:text-ink"
              >
                <IconX size={14} />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

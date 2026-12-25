import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { COLLECTIONS_KEY, UNSORTED } from "@/hooks/use-collections";
import { request } from "@/lib/api-client";
import { assertUploadable, uploadImageWithThumb } from "@/lib/upload";
import { urls } from "@/lib/urls";

export function parseLink(raw: string): string | null {
  const text = raw.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

async function saveImage(file: File, collectionId: string | null) {
  assertUploadable(file);
  const image = await uploadImageWithThumb(file, "collections");
  await request(urls.CollectionItems, {
    method: "POST",
    body: { type: "image", collectionId, ...image },
  });
}

export function useAddItems(target: string) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const collectionId = target === UNSORTED ? null : target;

  // note: berurutan, bukan paralel, supaya urutan item mengikuti urutan file dan memori HP tidak penuh oleh banyak gambar sekaligus
  const run = async (jobs: (() => Promise<unknown>)[]) => {
    setError(null);
    setPending((n) => n + jobs.length);
    let ok = true;
    for (const job of jobs) {
      try {
        await job();
      } catch (err) {
        ok = false;
        setError(err instanceof Error ? err.message : "Could not save the item");
      } finally {
        setPending((n) => n - 1);
      }
    }
    await queryClient.invalidateQueries({ queryKey: COLLECTIONS_KEY });
    return ok;
  };

  return {
    pending,
    error,
    clearError: () => setError(null),
    addFiles: (files: File[]) => run(files.map((file) => () => saveImage(file, collectionId))),
    addLink: (raw: string) =>
      run([
        async () => {
          const url = parseLink(raw);
          if (!url) throw new Error("Enter a valid link.");
          await request(urls.CollectionItems, {
            method: "POST",
            body: { type: "link", collectionId, url },
          });
        },
      ]),
  };
}

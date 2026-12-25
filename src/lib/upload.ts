import { request } from "@/lib/api-client";
import { readImageMeta } from "@/lib/image";
import type { IApi } from "@/lib/types";
import { urls } from "@/lib/urls";

export const UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp";
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export function assertUploadable(file: File) {
  if (!UPLOAD_ACCEPT.split(",").includes(file.type)) {
    throw new Error(`${file.name}: only JPG, PNG, and WebP images are supported.`);
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    throw new Error(`${file.name}: image must be 5 MB or smaller.`);
  }
}

export function pickImage(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = UPLOAD_ACCEPT;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

async function uploadFile(file: Blob, name: string, location: string): Promise<string> {
  const form = new FormData();
  form.append("file", file, name);
  form.append("location", location);
  const res = await request<IApi<{ path: string }>>(urls.Uploads, {
    method: "POST",
    body: form,
  });
  return res.data.path;
}

export async function uploadImageWithThumb(file: File, location: string) {
  const meta = await readImageMeta(file);
  const [path, thumbPath] = await Promise.all([
    uploadFile(file, file.name, location),
    uploadFile(meta.thumb, "thumb.webp", location),
  ]);
  return {
    path,
    thumbPath,
    mime: file.type,
    size: file.size,
    width: meta.width,
    height: meta.height,
  };
}

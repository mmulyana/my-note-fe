import { useEffect, useRef, useState, type FormEvent } from "react";
import { IconPhotoPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAddItems } from "@/hooks/use-add-items";
import { UNSORTED, useCollections } from "@/hooks/use-collections";
import { UPLOAD_ACCEPT } from "@/lib/upload";

interface AddItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTarget: string;
}

export function AddItemDialog({ open, onOpenChange, defaultTarget }: AddItemDialogProps) {
  const { collections } = useCollections(open);
  const [target, setTarget] = useState(defaultTarget);
  const [link, setLink] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { pending, error, clearError, addFiles, addLink } = useAddItems(target);
  const busy = pending > 0;

  useEffect(() => {
    if (!open) return;
    setTarget(defaultTarget);
    setLink("");
    clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultTarget]);

  const submitFiles = async (files: File[]) => {
    if (busy || files.length === 0) return;
    if (await addFiles(files)) onOpenChange(false);
  };

  const submitLink = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !link.trim()) return;
    if (await addLink(link)) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onPaste={(e) => {
          const files = Array.from(e.clipboardData.files);
          if (files.length === 0) return;
          e.preventDefault();
          submitFiles(files);
        }}
      >
        <DialogHeader>
          <DialogTitle>Add to collection</DialogTitle>
          <DialogDescription>Paste a link or upload images up to 5 MB.</DialogDescription>
        </DialogHeader>

        <Select value={target} onValueChange={setTarget} disabled={busy}>
          <SelectTrigger aria-label="Collection" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value={UNSORTED}>Unsorted</SelectItem>
            {collections.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <form onSubmit={submitLink} className="flex items-center gap-2">
          <input
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            aria-label="Link"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://"
            className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-transparent px-3 text-sm text-ink outline-none placeholder:text-ink-3 focus-visible:border-brand max-md:text-base"
          />
          <Button type="submit" size="lg" disabled={busy || !link.trim()}>
            Save link
          </Button>
        </form>

        <input
          ref={fileRef}
          type="file"
          accept={UPLOAD_ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            submitFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          size="lg"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <IconPhotoPlus />
          Upload images
        </Button>

        {busy && (
          <p role="status" className="text-xs text-ink-3">
            Saving {pending} {pending === 1 ? "item" : "items"}...
          </p>
        )}
        {error && (
          <p role="alert" className="text-xs text-red-500">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

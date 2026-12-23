import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTemplateActions } from "@/hooks/use-templates";

interface SaveTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  noteId: string;
  defaultName?: string;
}

export function SaveTemplateDialog({
  open,
  onOpenChange,
  noteId,
  defaultName = "",
}: SaveTemplateDialogProps) {
  const { create } = useTemplateActions();
  const [name, setName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(defaultName);
      setError(null);
    }
  }, [open, defaultName]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await create(noteId, name.trim());
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the template");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-sm"
        onClick={(e) => e.stopPropagation()}
        onEscapeKeyDown={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle>Save as template</DialogTitle>
          <DialogDescription>
            A copy of this note is saved. Later edits to the note do not change the template.
          </DialogDescription>
        </DialogHeader>

        <input
          autoFocus
          value={name}
          maxLength={200}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !busy) submit();
          }}
          placeholder="Template name"
          className="h-9 w-full rounded-lg border border-line bg-transparent px-3 text-sm text-ink outline-none placeholder:text-ink-4 focus-visible:border-brand"
        />

        {error && <p className="text-xs text-red-500">{error}</p>}

        <div className="flex justify-end">
          <Button size="sm" disabled={busy} onClick={submit}>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

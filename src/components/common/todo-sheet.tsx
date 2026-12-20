import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

interface TodoSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}

export function TodoSheet({ open, onOpenChange, title, children }: TodoSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        fit
        aria-describedby={undefined}
        // note: picker prioritas dan tanggal dirender di portal luar sheet, jadi interaksi di sana tidak boleh menutup sheet
        onInteractOutside={(e) => {
          if ((e.target as HTMLElement).closest?.("[data-picker-shell]")) e.preventDefault();
        }}
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <div aria-hidden className="mx-auto mt-2 h-1 w-10 flex-none rounded-full bg-ink/20" />
        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

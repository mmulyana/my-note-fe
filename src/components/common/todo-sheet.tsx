import { useEffect, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

interface TodoSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}

// note: clientHeight, bukan innerHeight, karena innerHeight ikut mengecil bersama keyboard di Chrome
function useKeyboardInset(active: boolean) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const update = () =>
      setInset(Math.max(0, Math.round(document.documentElement.clientHeight - vv.height - vv.offsetTop)));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      setInset(0);
    };
  }, [active]);

  return inset;
}

export function TodoSheet({ open, onOpenChange, title, children }: TodoSheetProps) {
  const keyboardInset = useKeyboardInset(open);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        fit
        aria-describedby={undefined}
        style={{ bottom: keyboardInset }}
        // note: picker prioritas dan tanggal dirender di portal luar sheet, jadi interaksi di sana tidak boleh menutup sheet
        onInteractOutside={(e) => {
          if ((e.target as HTMLElement).closest?.("[data-picker-shell]")) e.preventDefault();
        }}
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <div aria-hidden className="mx-auto mt-2 h-1 w-10 flex-none rounded-full bg-ink/20" />
        <div className="p-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

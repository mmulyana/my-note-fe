import { useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import { useAtomValue } from "jotai";
import { MobileTabBar } from "@/components/common/mobile-tab-bar";
import { NoteModal } from "@/components/editor/note-modal";
import { Sidebar } from "@/components/common/sidebar";
import { EditorSession } from "@/components/editor";
import { Topbar } from "@/components/common/topbar";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { editingDocAtom } from "@/store/document";

export default function AppLayout() {
  const isMobile = useIsMobile();
  const editingDoc = useAtomValue(editingDocAtom);

  return (
    <div className="h-full flex flex-row bg-[--bg]">
      <Sidebar />
      <MainContent />
      {editingDoc && <EditorSession key={editingDoc.id} doc={editingDoc} />}
      {!isMobile && <NoteModal />}
      {isMobile && <MobileTabBar />}
    </div>
  );
}

function MainContent() {
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  // note: header di luar area scroll, jadi lebar gutter scrollbar diukur dan dipakai sebagai padding header supaya sejajar dengan konten
  useEffect(() => {
    const root = rootRef.current;
    const main = mainRef.current;
    if (!root || !main) return;
    const update = () =>
      root.style.setProperty(
        "--scrollbar-gutter",
        `${main.offsetWidth - main.clientWidth}px`,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(main);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className="relative flex flex-1 flex-col min-w-0 overflow-hidden"
    >
      <Topbar />
      <main
        ref={mainRef}
        className="main-layout relative flex-1 px-[max(0px,calc(1rem-var(--scrollbar-gutter,0px)))] pt-14 pb-28 md:pb-1 max-lg:pt-15 overflow-y-auto min-w-0"
      >
        <Outlet />
      </main>
    </div>
  );
}

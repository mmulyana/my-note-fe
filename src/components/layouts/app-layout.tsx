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
  return (
    <div className="relative flex flex-1 flex-col min-w-0 overflow-hidden">
      <Topbar />
      <main className="main-layout relative flex-1 px-4 pt-14 pb-28 md:pb-1 max-lg:pt-15 overflow-y-auto min-w-0">
        <Outlet />
      </main>
    </div>
  );
}

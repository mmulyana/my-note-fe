import { useLocation } from "react-router-dom";
import { useSetAtom } from "jotai";
import { topbarActionsSlotAtom, topbarTitleSlotAtom } from "@/store/topbar";
import { AccountMenu } from "./account-menu";
import { HomeViewControls } from "./home-view-controls";

export function Topbar() {
  const { pathname } = useLocation();
  const setTitleSlot = useSetAtom(topbarTitleSlotAtom);
  const setActionsSlot = useSetAtom(topbarActionsSlotAtom);
  const usesTitleSlot =
    pathname.startsWith("/folder/") || pathname.startsWith("/note/");

  return (
    <header className="absolute inset-x-0 top-0 z-30 flex h-12 items-center gap-3.5 px-4 max-lg:h-[64px] max-lg:pt-2 justify-between bg-linear-to-b from-bg via-bg/82 via-65% to-transparent">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {usesTitleSlot ? (
          <div
            ref={setTitleSlot}
            className="flex min-w-0 items-center gap-1.5"
          />
        ) : (
          <h1 className="min-w-0 truncate text-[17px] font-semibold text-ink">
            {getPageTitle(pathname)}
          </h1>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {pathname === "/" && <HomeViewControls />}
        <div ref={setActionsSlot} className="flex items-center" />
        <AccountMenu />
      </div>
    </header>
  );
}

function getPageTitle(pathname: string) {
  if (pathname === "/") return "Notes";
  if (pathname === "/todos") return "Task";
  if (pathname === "/todos/completed") return "Completed";
  if (pathname === "/folders") return "Folders";
  if (pathname === "/archive") return "Archive";
  if (pathname === "/trash") return "Trash";

  const [, section, value] = pathname.split("/");
  if (section === "label" && value) return decodeURIComponent(value);
  if (section === "note") return "Note";

  return "My Note";
}

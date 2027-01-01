import { useLocation } from "react-router-dom";
import { useSetAtom } from "jotai";
import { topbarActionsSlotAtom, topbarTitleSlotAtom } from "@/store/topbar";
import { HOME_PATH } from "@/lib/constants";
import { AccountMenu } from "./account-menu";
import { HomeViewControls } from "./home-view-controls";
import { LabelFilterMenu } from "./label-filter-menu";

export function Topbar() {
  const { pathname } = useLocation();
  const setTitleSlot = useSetAtom(topbarTitleSlotAtom);
  const setActionsSlot = useSetAtom(topbarActionsSlotAtom);
  const usesTitleSlot =
    pathname.startsWith("/folder/") ||
    pathname.startsWith("/note/") ||
    pathname.startsWith("/collections/");
  const hasLabelFilter =
    [HOME_PATH, "/pinned", "/archive"].includes(pathname) ||
    pathname.startsWith("/folder/");

  return (
    <header className="absolute inset-x-0 top-0 z-30 flex h-12 items-center gap-3.5 pl-3.5 pr-[22px] max-lg:h-[64px] max-lg:pt-2 justify-between bg-linear-to-b from-bg via-bg/82 via-65% to-transparent">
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
        {/* note: opacity di wrapper mematikan backdrop-filter anak (blur glass hilang), jadi hanya ikon yang dipudarkan */}
        <div className="flex items-center [&_svg]:opacity-75">
          {hasLabelFilter && <LabelFilterMenu />}
          {pathname === HOME_PATH && <HomeViewControls />}
          <div ref={setActionsSlot} className="flex items-center" />
        </div>
        <AccountMenu />
      </div>
    </header>
  );
}

function getPageTitle(pathname: string) {
  if (pathname === HOME_PATH) return "Notes";
  if (pathname === "/todos") return "Task";
  if (pathname === "/todos/completed") return "Completed";
  if (pathname === "/collections") return "Collections";
  if (pathname === "/folders") return "Folders";
  if (pathname === "/archive") return "Archive";
  if (pathname === "/trash") return "Trash";

  const [, section, value] = pathname.split("/");
  if (section === "label" && value) return decodeURIComponent(value);
  if (section === "note") return "Note";

  return "My Note";
}

import { NavLink, useLocation } from "react-router-dom";
import { memo, useEffect, useRef, useState, type ComponentType } from "react";
import {
  IconCircleCheck,
  IconInbox,
  IconLayoutSidebar,
  IconLayoutSidebarFilled,
  IconPin,
  IconPlus,
  IconSearch,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useApi } from "@/hooks/use-api";
import { urls } from "@/lib/urls";
import type { Counts, IApi } from "@/lib/types";
import { SearchDialog } from "@/components/common/search-dialog";
import { UNSORTED, useCollections } from "@/hooks/use-collections";
import { NewCollectionMenu } from "@/components/collections/new-collection-menu";
import NewNoteButton from "./new-note-button";
import FoldersWrapper from "./folders-wrapper";
import LabelsWrapper from "./labels-wrapper";
import {
  AllNotesIcon,
  AppLogoIcon,
  ArchiveIcon,
  CollectionsIcon,
  TodoIcon,
} from "@/components/icons";
import { HOME_PATH } from "@/lib/constants";

type NavItem = {
  to: string;
  label: string;
  count?: keyof Counts;
  icon: ComponentType<{ className?: string }>;
  activeColor: string;
};

const topItems: NavItem[] = [
  { to: HOME_PATH, label: "Notes", count: "notes", icon: AllNotesIcon, activeColor: "text-blue-600" },
  { to: "/todos", label: "Task", count: "todos", icon: TodoIcon, activeColor: "text-teal-600" },
  { to: "/collections", label: "Collections", icon: CollectionsIcon, activeColor: "text-violet-600" },
];

const pinnedItem: NavItem = {
  to: "/pinned",
  label: "Pinned",
  icon: IconPin,
  activeColor: "text-rose-600",
};

const allItem: NavItem = {
  to: HOME_PATH,
  label: "All",
  count: "notes",
  icon: AllNotesIcon,
  activeColor: "text-blue-600",
};

const archiveItem: NavItem = {
  to: "/archive",
  label: "Archive",
  count: "archive",
  icon: ArchiveIcon,
  activeColor: "text-amber-600",
};

const taskAllItem: NavItem = {
  to: "/todos",
  label: "All",
  count: "todos",
  icon: TodoIcon,
  activeColor: "text-teal-600",
};

const completedItem: NavItem = {
  to: "/todos/completed",
  label: "Completed",
  icon: IconCircleCheck,
  activeColor: "text-teal-600",
};

const noteItems = [allItem, pinnedItem, archiveItem];
const taskItems = [taskAllItem, completedItem];

const collectionItems: NavItem[] = [
  { to: "/collections", label: "All", icon: CollectionsIcon, activeColor: "text-violet-600" },
  {
    to: `/collections/${UNSORTED}`,
    label: "Unsorted",
    icon: IconInbox,
    activeColor: "text-violet-600",
  },
];

const moduleItems = {
  [HOME_PATH]: noteItems,
  "/todos": taskItems,
  "/collections": collectionItems,
};

function activeModule(pathname: string): keyof typeof moduleItems {
  if (pathname.startsWith("/todos")) return "/todos";
  if (pathname.startsWith("/collections")) return "/collections";
  return HOME_PATH;
}

const iconButton =
  "h-8 w-8 flex items-center justify-center rounded-[8px] text-ink-2 transition-[color,transform,opacity] duration-150 hover:text-ink-1 hover:cursor-pointer active:scale-[0.94]";

export const Sidebar = memo(function Sidebar() {
  const isMobile = useIsMobile();
  const [sidebar, setSidebar] = useLocalStorage("sidebar", true);

  useEffect(() => {
    if (isMobile) document.documentElement.style.setProperty("--app-sidebar-width", "0px");
  }, [isMobile]);

  if (isMobile) return null;

  return <SidebarNav sidebar={sidebar} onToggle={() => setSidebar(!sidebar)} />;
});

type SidebarNavProps = {
  sidebar: boolean;
  onToggle?: () => void;
};

function SidebarNav({ sidebar, onToggle }: SidebarNavProps) {
  const module = activeModule(useLocation().pathname);
  const onCollections = module === "/collections";
  const { collections, unsorted, notes } = useCollections(onCollections);
  const { data: counts } = useApi<IApi<Counts>>({
    url: urls.NotesCounts,
    queryKey: ["notes", "counts"],
  });

  const navCount = (item: NavItem) => {
    if (item.to === "/collections") return collections.length + notes.length;
    if (item.to === `/collections/${UNSORTED}`) return unsorted.count;
    return item.count ? Number(counts?.data?.[item.count] ?? 0) : 0;
  };

  const rootRef = useRef<HTMLDivElement>(null);
  const desktop = Boolean(onToggle);

  // note: lebar diukur dari elemennya, bukan konstanta, karena sidebar yang diciutkan lebarnya mengikuti isi; halaman yang memakai --app-sidebar-width ikut bergeser kalau angkanya meleset
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !desktop) return;
    const publish = () =>
      document.documentElement.style.setProperty(
        "--app-sidebar-width",
        `${el.getBoundingClientRect().width}px`,
      );
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, [desktop]);

  return (
    <div
      ref={rootRef}
      className={cn(
        "h-full max-lg:pt-2",
        onToggle && "flex-none",
        onToggle && (sidebar ? "w-64" : "w-fit"),
        !onToggle && "min-h-0 w-full",
      )}
    >
      <nav
        className={cn(
          "flex h-full flex-col",
          onToggle && "border-r border-line",
          onToggle && (sidebar ? "w-64 sidebar-reveal" : "w-fit"),
        )}
      >
        {sidebar ? (
          <div className="flex h-12 flex-none w-full items-center gap-2 px-2.5 sidebar-logo-enter">
            <AppLogoIcon className="ml-1 shrink-0" size={20} />
            <div className="ml-auto flex items-center gap-0.5">
              <SidebarSearch />
              {onCollections ? (
                <NewCollectionMenu>
                  <button type="button" aria-label="New collection or item" className={iconButton}>
                    <IconPlus size={18} />
                  </button>
                </NewCollectionMenu>
              ) : (
                <NewNoteButton sidebar={false} triggerClassName={iconButton} />
              )}
            {onToggle && (
              <button
                onClick={onToggle}
                aria-label="Collapse sidebar"
                className={iconButton}
              >
                <IconLayoutSidebar size={18} />
              </button>
            )}
            </div>
          </div>
        ) : (
          <div className="group flex h-12 w-fit flex-none items-center px-2.5">
            <div className="flex h-8 w-8 items-center justify-center">
              <AppLogoIcon className="shrink-0" size={20} />
            </div>
            {onToggle && (
              <button
                onClick={onToggle}
                aria-label="Expand sidebar"
                className={cn(
                  iconButton,
                  "absolute bg-surface-2 opacity-0 group-hover:opacity-100",
                )}
              >
                <IconLayoutSidebarFilled width={18} height={18} />
              </button>
            )}
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5">
        <div className={cn("flex-none", sidebar && "sidebar-content-enter")}>
          <div
            className={cn(
              "mt-1 flex gap-1",
              sidebar ? "flex-row" : "flex-col",
            )}
          >
            {!sidebar &&
              (onCollections ? (
                <NewCollectionMenu>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="New collection or item"
                    className="rounded-md text-ink hover:bg-surface-hi"
                  >
                    <IconPlus />
                  </Button>
                </NewCollectionMenu>
              ) : (
                <NewNoteButton sidebar={false} />
              ))}
            {topItems.map((item) => (
              <TopLink
                key={item.to}
                item={item}
                sidebar={sidebar}
                // note: tab atas adalah penanda modul yang aktif, bukan link ke satu halaman, jadi tetap aktif di sub-halaman seperti /todos/completed
                active={item.to === module}
              />
            ))}
          </div>
          <div className="mt-2 flex flex-col gap-1">
            {moduleItems[module].slice(sidebar ? 0 : 1).map(
              (item) => (
                <TopLink
                  key={item.to}
                  item={item}
                  sidebar={sidebar}
                  count={navCount(item)}
                  wide
                />
              ),
            )}
          </div>
        </div>
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            sidebar && "sidebar-folders-enter",
          )}
        >
          {module === HOME_PATH && (
            <>
              <FoldersWrapper sidebar={sidebar} />
              <LabelsWrapper sidebar={sidebar} />
            </>
          )}
        </div>
        </div>
      </nav>
    </div>
  );
}

function SidebarSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search notes"
        title="Search (Ctrl+K)"
        className={iconButton}
      >
        <IconSearch size={18} />
      </button>
      <SearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

type TopLinkProps = {
  item: NavItem;
  sidebar: boolean;
  count?: number;
  wide?: boolean;
  active?: boolean;
};

function TopLink({
  item,
  sidebar,
  count = 0,
  wide,
  active,
}: TopLinkProps) {
  const { to, label, icon: Icon, activeColor } = item;
  return (
    <NavLink
      to={to}
      end
      aria-label={label}
      className={cn("flex", wide && sidebar && "w-full")}
    >
      {({ isActive: routeActive }) => {
        const isActive = active ?? routeActive;
        const animated = sidebar && !wide;
        const showLabel = sidebar && (wide || isActive);
        return (
          <span
            className={cn(
              "flex h-8 items-center rounded-full text-sm font-medium text-nowrap transition-[background-color,color,padding] duration-200",
              isActive
                ? "bg-line/60 font-semibold text-ink"
                : "text-ink/60 hover:bg-line/60 hover:text-ink",
              animated
                ? cn("px-[7px]", isActive && "pr-3")
                : cn("gap-2 px-2", !sidebar && "w-8 justify-center gap-0 px-0", wide && sidebar && "w-full pr-4"),
            )}
          >
            <Icon className={cn("h-4.5 w-4.5 shrink-0", isActive && activeColor)} />
            {animated ? (
              // note: grid 0fr ke 1fr menganimasikan lebar sesuai isi teks; max-width tidak bisa karena batasnya jauh di atas lebar teks, jadi animasinya terasa tidak simetris
              <span
                aria-hidden={!isActive}
                className={cn(
                  "grid transition-[grid-template-columns,opacity,margin] duration-200",
                  isActive ? "ml-2 grid-cols-[1fr] opacity-100" : "ml-0 grid-cols-[0fr] opacity-0",
                )}
              >
                <span className="min-w-0 overflow-hidden">{label}</span>
              </span>
            ) : (
              showLabel && label
            )}
            {wide && sidebar && count > 0 && (
              <span className="ml-auto text-xs font-normal text-ink-3 tabular-nums">
                {count}
              </span>
            )}
          </span>
        );
      }}
    </NavLink>
  );
}

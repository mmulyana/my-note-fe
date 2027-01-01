import type { ComponentType } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { MobileNewNoteButton } from "@/components/common/mobile-new-note-button";
import { MobileNewTodoButton } from "@/components/common/mobile-new-todo-button";
import { MobileNewCollectionButton } from "@/components/common/mobile-new-collection-button";
import { AllNotesIcon, CollectionsIcon, TodoIcon } from "@/components/icons";
import { HOME_PATH } from "@/lib/constants";

type Tab = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  match: (pathname: string) => boolean;
};

const TABS: Tab[] = [
  {
    to: HOME_PATH,
    label: "Notes",
    icon: AllNotesIcon,
    match: (p) => !p.startsWith("/todos") && !p.startsWith("/collections"),
  },
  { to: "/todos", label: "Task", icon: TodoIcon, match: (p) => p.startsWith("/todos") },
  {
    to: "/collections",
    label: "Collections",
    icon: CollectionsIcon,
    match: (p) => p.startsWith("/collections"),
  },
];

const itemClass =
  "flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors";

export function MobileTabBar() {
  const { pathname } = useLocation();

  if (pathname.startsWith("/note/")) return null;

  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-2"
    >
      <div className="glass flex h-12 w-fit items-stretch gap-0.5 rounded-full p-1">
        {TABS.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <NavLink
              key={to}
              to={to}
              aria-label={label}
              className={cn(
                itemClass,
                active ? "bg-ink/10 text-ink" : "text-ink/55",
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {active && label}
            </NavLink>
          );
        })}
      </div>
      {pathname === "/todos" ? (
        <MobileNewTodoButton />
      ) : pathname.startsWith("/collections") ? (
        <MobileNewCollectionButton />
      ) : (
        <MobileNewNoteButton />
      )}
    </nav>
  );
}

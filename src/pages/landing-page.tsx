import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AppLogoIcon } from "@/components/icons";
import { Shot } from "@/components/landing/shot";
import { useGuestLogin } from "@/hooks/use-guest-login";
import { cn } from "@/lib/utils";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const primaryButton = cn(
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-ink px-5 text-[15px] font-medium text-bg transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60",
  focusRing,
);

const secondaryButton = cn(
  "inline-flex h-11 items-center justify-center rounded-[10px] border border-line-2 px-5 text-[15px] font-medium text-ink transition-colors duration-150 hover:bg-surface-hi",
  focusRing,
);

export default function LandingPage() {
  const { loginAsGuest, isPending, error } = useGuestLogin();

  const actions = (
    <div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={loginAsGuest}
          className={primaryButton}
        >
          {isPending ? "Opening…" : "Try without an account"}
        </button>
        <Link to="/register" className={secondaryButton}>
          Sign up
        </Link>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          {error.message}
        </p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      <header className="mx-auto flex h-16 max-w-290 items-center justify-between px-5 md:px-8">
        <div className="flex items-center gap-2.5 text-[17px] font-semibold">
          <AppLogoIcon size={24} />
          My Note
        </div>
        <Link
          to="/login"
          className={cn(
            "-mr-3 rounded-[10px] px-3 py-2 text-[15px] font-medium text-ink-2 transition-colors duration-150 hover:text-ink",
            focusRing,
          )}
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-290 px-5 md:px-8">
        <section className="pt-12 md:pt-20">
          <h1 className="text-[36px] leading-[1.05] font-medium tracking-[-0.02em] md:text-[64px] md:tracking-[-0.03em]">
            <span className="block">Write it all in one note</span>{" "}
            <span className="block">Find it sorted later</span>
          </h1>
          <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,36rem)_auto] md:items-end md:justify-between">
            <p className="text-lg leading-7 text-ink-2">
              Tasks, pictures and links stay in the note where you wrote them.
              My Note also gathers them into one task list and a set of
              collections.
            </p>
            {actions}
          </div>
          <Shot
            name="note"
            mobile={{ width: 390, height: 760 }}
            eager
            width={1280}
            height={900}
            alt="A note called Software factory with three tasks, a Rust snippet and a diagram of a ticket moving from build to ship"
            className="mt-12 overflow-hidden rounded-2xl border border-line-2 max-md:mx-auto max-md:max-w-85 md:mt-16"
          />
        </section>

        <section className="grid items-center gap-10 pt-24 md:pt-40 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-16">
          <FeatureText title="Every checkbox ends up in one list">
            Add a deadline, a priority or a tag while you write. The Task page
            collects tasks from all your notes, and each one shows the note it
            came from.
          </FeatureText>
          <Shot
            name="tasks"
            mobile={{ width: 390, height: 540 }}
            width={748}
            height={580}
            alt="Task list showing tasks from three notes, each labelled with its priority, deadline and source note"
            className="mask-[linear-gradient(to_bottom,black_75%,transparent)]"
          />
        </section>

        <section className="pt-24 md:pt-40">
          <FeatureText title="Pictures and links stack up by note" wide>
            Any note with images or links gets its own stack in Collections, so
            you can flip through them without opening the note.
          </FeatureText>
          <Shot
            name="collections"
            mobile={{ width: 378, height: 391 }}
            width={747}
            height={228}
            alt="Three stacks of diagrams from notes about a software factory, RAG and Next.js caching"
            className="mt-10 md:mt-14"
          />
        </section>

        <section className="grid items-center gap-10 pt-24 md:pt-40 lg:grid-cols-2 lg:gap-16">
          <Shot
            name="typing"
            width={500}
            height={310}
            alt="Typing @ on a task opens a menu with deadline, priority and tags"
            className="max-lg:order-last"
          />
          <FeatureText title="Your hands stay on the keyboard">
            Type <Key>@</Key> on a task for its deadline, priority or tags,{" "}
            <Key>#</Key> for a label, and <Key>/</Key> for headings, tables,
            images and reminders.
          </FeatureText>
        </section>

        <section className="mt-24 border-t border-line py-20 md:mt-40 md:py-28">
          <h2 className="text-[32px] leading-[1.1] font-medium tracking-[-0.02em] md:text-[44px]">
            Start with an empty note
          </h2>
          <p className="mt-4 mb-8 max-w-xl text-lg leading-7 text-ink-2">
            Open the app as a guest and write something. If you want to keep it,
            turn the guest account into a full one from inside the app.
          </p>
          {actions}
        </section>
      </main>
    </div>
  );
}

function FeatureText({
  title,
  wide,
  children,
}: {
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        wide && "grid gap-x-16 md:grid-cols-2 md:items-end",
      )}
    >
      <h2 className="text-[32px] leading-[1.1] font-medium tracking-[-0.02em] text-balance md:text-[40px]">
        {title}
      </h2>
      <p className={cn("mt-4 text-[17px] leading-7 text-ink-2", wide && "md:mt-0")}>
        {children}
      </p>
    </div>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="mono inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-line-2 bg-surface px-1.5 text-[13px] text-ink">
      {children}
    </kbd>
  );
}

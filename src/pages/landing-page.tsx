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
            <span className="block">Write it down now</span>{" "}
            <span className="block">Find it again later</span>
          </h1>
          <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,36rem)_auto] md:items-end md:justify-between">
            <p className="text-lg leading-7 text-ink-2">
              Half a thought, a code snippet, a page of meeting notes. Every
              note stays in view on one board, so you can pick up where you
              stopped writing.
            </p>
            {actions}
          </div>
          <Shot
            name="home"
            mobile={{ width: 390, height: 760 }}
            eager
            width={1360}
            height={850}
            alt="The home board with sixteen notes side by side, from short thoughts to notes with lists, code and diagrams"
            className="mt-12 overflow-hidden rounded-2xl border border-line-2 max-md:mx-auto max-md:max-w-85 md:mt-16"
          />
        </section>

        <section className="grid items-center gap-10 pt-24 md:pt-40 lg:grid-cols-2 lg:gap-16">
          <FeatureText title="Keep typing, the formatting follows">
            Type <Key>/</Key> for headings, lists, tables and images, or{" "}
            <Key>#</Key> to label a note. Markdown you paste in turns into
            formatted text.
          </FeatureText>
          <Shot
            name="writing"
            width={520}
            height={500}
            alt="A note about learning Rust with the slash menu open, listing headings, lists, a checkbox and a table"
            className="mx-auto w-full max-w-130 mask-[linear-gradient(to_bottom,black_75%,transparent)]"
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

        <section className="grid items-center gap-10 pt-24 md:pt-40 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-16">
          <FeatureText title="Every checkbox ends up in one list">
            Type <Key>@</Key> on a checkbox to give it a deadline, a priority or
            a tag. The Task page collects them from all your notes.
          </FeatureText>
          <Shot
            name="tasks"
            mobile={{ width: 390, height: 540 }}
            width={748}
            height={450}
            alt="Task list showing tasks from three notes, each labelled with its priority, deadline and source note"
            className="mask-[linear-gradient(to_bottom,black_75%,transparent)]"
          />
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

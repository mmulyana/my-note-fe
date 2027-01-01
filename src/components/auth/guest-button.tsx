import { FormError } from "@/components/auth/auth-fields";
import { useGuestLogin } from "@/hooks/use-guest-login";

export function GuestButton() {
  const { loginAsGuest, isPending, error } = useGuestLogin();

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex items-center gap-3 text-[12px] text-ink-3">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <FormError message={error?.message} />
      <button
        type="button"
        disabled={isPending}
        onClick={loginAsGuest}
        className="cursor-pointer rounded-[8px] border border-line-2 bg-surface-hi px-4 py-2.75 text-sm font-medium text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Please wait…" : "Continue as guest"}
      </button>
    </div>
  );
}

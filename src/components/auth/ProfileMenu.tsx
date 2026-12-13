import { LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

type ProfileMenuProps = {
  className?: string;
};

export function ProfileMenu({ className }: ProfileMenuProps) {
  const auth = useAuth();

  if (auth.isLoading) {
    return <span className={cn("text-xs text-muted-foreground", className)}>…</span>;
  }

  if (!auth.enabled) {
    return null;
  }

  if (!auth.user) {
    return (
      <Button type="button" variant="outline" size="sm" className={cn("h-10 gap-1.5", className)} asChild>
        <a href={auth.signInHref}>
          <LogIn className="h-4 w-4" />
          <span className="hidden sm:inline">Sign in</span>
          <span className="sm:hidden">Google</span>
        </a>
      </Button>
    );
  }

  const initial = (auth.user.name?.[0] ?? auth.user.email[0] ?? "?").toUpperCase();

  return (
    <div className={cn("flex max-w-[min(100%,16rem)] items-center gap-2", className)}>
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary"
        aria-hidden
      >
        {initial}
      </div>
      <div className="min-w-0 hidden text-right sm:block">
        {auth.user.name ? (
          <p className="truncate text-sm font-medium leading-tight text-foreground">{auth.user.name}</p>
        ) : null}
        <p className="truncate text-[12px] leading-tight text-muted-foreground">{auth.user.email}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-10 shrink-0 gap-1 px-2.5"
        disabled={auth.isSigningOut}
        onClick={() => auth.signOut()}
        aria-label="Sign out"
      >
        <LogOut className="h-4 w-4" />
        <span className="hidden lg:inline">{auth.isSigningOut ? "…" : "Sign out"}</span>
      </Button>
    </div>
  );
}
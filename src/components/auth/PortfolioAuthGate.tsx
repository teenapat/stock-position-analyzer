import { useAuth } from "@/hooks/use-auth";

export function PortfolioSignInHint() {
  const auth = useAuth();
  if (!auth.enabled || auth.user || auth.isLoading) {
    return null;
  }
  return (
    <p className="text-sm text-muted-foreground">
      Sign in with Google (top right) to save positions to your portfolio.
    </p>
  );
}
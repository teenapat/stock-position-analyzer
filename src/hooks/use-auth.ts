import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchAuthMe, googleSignInPath, logout } from "@/services/api-client";

export function useAuth() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchAuthMe,
    staleTime: 60_000,
    retry: false,
  });

  const signOutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["auth", "me"] });
      void qc.invalidateQueries({ queryKey: ["positions"] });
    },
  });

  const enabled = query.data?.enabled ?? false;
  const user = query.data?.user ?? null;
  const portfolioReady = !enabled || Boolean(user);

  return {
    ...query,
    enabled,
    user,
    portfolioReady,
    signInHref: googleSignInPath,
    signOut: () => signOutMutation.mutate(),
    isSigningOut: signOutMutation.isPending,
  };
}
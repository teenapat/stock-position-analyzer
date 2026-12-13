import { useQuery } from "@tanstack/react-query";
import { listPositions } from "@/services/api-client";
import { useAuth } from "@/hooks/use-auth";

export function usePositions() {
  const { portfolioReady, enabled } = useAuth();
  return useQuery({
    queryKey: ["positions"],
    queryFn: listPositions,
    enabled: portfolioReady,
    retry: (count, err) => {
      if (err && typeof err === "object" && "code" in err && err.code === "UNAUTHORIZED") {
        return false;
      }
      return count < 1;
    },
    refetchOnMount: "always",
    staleTime: 30_000,
    meta: { authEnabled: enabled },
  });
}
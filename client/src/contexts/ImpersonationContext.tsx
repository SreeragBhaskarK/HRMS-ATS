import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export interface ImpersonationTarget {
  logId: number;
  // Impersonating a specific user
  targetUser?: {
    id: number;
    name: string | null;
    email: string | null;
    role: string;
    avatarUrl: string | null;
  } | null;
  // OR impersonating a role
  targetRoleData?: {
    id: number;
    name: string;
    slug: string;
    dataScope: string;
    moduleAccess: string | null;
  } | null;
  startedAt: Date;
}

interface ImpersonationContextValue {
  impersonation: ImpersonationTarget | null;
  startImpersonation: (opts: {
    targetUserId?: number;
    targetRole?: string;
  }) => Promise<void>;
  endImpersonation: () => Promise<void>;
  isImpersonating: boolean;
  /** The display label for the banner */
  impersonationLabel: string;
}

const ImpersonationContext = createContext<ImpersonationContextValue | null>(
  null
);

export function ImpersonationProvider({ children }: { children: ReactNode }) {
  const [impersonation, setImpersonation] =
    useState<ImpersonationTarget | null>(null);

  const startMutation = trpc.impersonation.start.useMutation({
    onError: e => toast.error(`Could not start impersonation: ${e.message}`),
  });

  const endMutation = trpc.impersonation.end.useMutation({
    onError: e => toast.error(`Could not end impersonation: ${e.message}`),
  });

  const startImpersonation = useCallback(
    async (opts: { targetUserId?: number; targetRole?: string }) => {
      const result = await startMutation.mutateAsync(opts);
      setImpersonation({
        logId: result.logId,
        targetUser: result.targetUser,
        targetRoleData: result.targetRoleData,
        startedAt: result.startedAt,
      });
      const label = result.targetUser
        ? (result.targetUser.name ?? result.targetUser.email ?? "User")
        : (result.targetRoleData?.name ?? opts.targetRole ?? "Role");
      toast.success(`Now viewing as: ${label}`);
    },
    [startMutation]
  );

  const endImpersonation = useCallback(async () => {
    if (!impersonation) return;
    await endMutation.mutateAsync({ logId: impersonation.logId });
    setImpersonation(null);
    toast.success("Exited view mode");
  }, [impersonation, endMutation]);

  const impersonationLabel = impersonation
    ? impersonation.targetUser
      ? `${impersonation.targetUser.name ?? impersonation.targetUser.email} (${impersonation.targetUser.role})`
      : (impersonation.targetRoleData?.name ?? "Unknown Role")
    : "";

  return (
    <ImpersonationContext.Provider
      value={{
        impersonation,
        startImpersonation,
        endImpersonation,
        isImpersonating: !!impersonation,
        impersonationLabel,
      }}
    >
      {children}
    </ImpersonationContext.Provider>
  );
}

export function useImpersonation() {
  const ctx = useContext(ImpersonationContext);
  if (!ctx)
    throw new Error(
      "useImpersonation must be used within ImpersonationProvider"
    );
  return ctx;
}

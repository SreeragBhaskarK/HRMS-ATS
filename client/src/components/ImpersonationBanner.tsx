import { useImpersonation } from "@/contexts/ImpersonationContext";
import { Button } from "@/components/ui/button";
import { Eye, X } from "lucide-react";

export default function ImpersonationBanner() {
  const { isImpersonating, impersonationLabel, endImpersonation } = useImpersonation();

  if (!isImpersonating) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-between px-4 py-2 bg-amber-500 text-white shadow-lg"
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <Eye className="w-4 h-4 shrink-0" />
        <span>
          You are viewing as{" "}
          <strong className="font-bold">{impersonationLabel}</strong>
          {" "}— read-only preview mode
        </span>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="bg-white text-amber-700 border-white hover:bg-amber-50 hover:text-amber-800 gap-1 shrink-0"
        onClick={endImpersonation}
      >
        <X className="w-3.5 h-3.5" />
        Exit View Mode
      </Button>
    </div>
  );
}

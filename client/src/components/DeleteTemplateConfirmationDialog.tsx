import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertCircle } from "lucide-react";

interface DeleteTemplateConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateName: string;
  templateDescription?: string;
  isLoading?: boolean;
  onConfirm: () => void;
}

export function DeleteTemplateConfirmationDialog({
  open,
  onOpenChange,
  templateName,
  templateDescription,
  isLoading = false,
  onConfirm,
}: DeleteTemplateConfirmationDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <AlertDialogTitle>Delete Template</AlertDialogTitle>
              <AlertDialogDescription className="mt-2">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-foreground">
                  "{templateName}"
                </span>
                ?
                {templateDescription && (
                  <div className="mt-2 text-sm text-muted-foreground italic">
                    "{templateDescription}"
                  </div>
                )}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 my-4">
          <p className="text-sm text-destructive font-medium">
            ⚠️ This action cannot be undone. The template will be permanently
            deleted.
          </p>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? "Deleting..." : "Delete Template"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

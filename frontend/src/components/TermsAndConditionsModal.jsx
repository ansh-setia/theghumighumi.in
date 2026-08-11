import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { TermsAndConditionsContent } from "@/components/TermsAndConditionsContent";
import { Button } from "@/components/ui/button";
import { FileText, Check } from "lucide-react";

export function TermsAndConditionsModal({ open, onOpenChange, onAccept }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl p-6 sm:p-8 border border-border bg-card shadow-2xl space-y-6">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider">
            <FileText className="h-4 w-4" /> Legal Agreement
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold font-display text-foreground">
            Terms & Conditions and Disclaimer
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Please read the complete terms below governing trip registration, safety, and participant responsibilities.
          </DialogDescription>
        </DialogHeader>

        <TermsAndConditionsContent />

        <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground font-medium">
            Selecting the checkbox on the booking panel confirms your acceptance.
          </p>
          <Button
            onClick={() => {
              if (onAccept) onAccept();
              onOpenChange(false);
            }}
            className="w-full sm:w-auto rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 font-semibold text-xs sm:text-sm cursor-pointer"
            data-testid="accept-tc-modal-btn"
          >
            <Check className="h-4 w-4 mr-1.5 inline" /> I Understand & Agree
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

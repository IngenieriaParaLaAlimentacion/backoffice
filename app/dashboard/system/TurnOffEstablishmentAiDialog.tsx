"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Loader2, Search, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { listEstablishmentsAction } from "@/services/establishment.service";
import { EstablishmentResponse } from "@/types/establishment";
import { AiDisabledEstablishment } from "@/types/system";
import { SYSTEM_AI } from "@/constants/system";
import {
  DIALOG_POPUP_CLASS,
  OVERLAY_CLASS,
  PILL_CLASS,
  TONE_PILL_CLASS,
} from "@/constants/theme";
import { formatEstablishmentLocation } from "@/lib/format";
import { getErrorMessage } from "@/lib/errorMessages";
import { cn } from "@/lib/utils";

const copy = SYSTEM_AI.turnOffDialog;

/** Mounted only while open, so every opening starts with an empty search. */
type TurnOffEstablishmentAiDialogProps = {
  /** Establishments already off: listed, but not offered again. */
  disabledIds: ReadonlySet<string>;
  onClose: () => void;
  /** Throwing keeps the dialog open with the error. */
  onTurnOff: (establishment: AiDisabledEstablishment) => Promise<void>;
};

/**
 * Two steps: find the establishment, then confirm turning its AI off. The
 * confirmation is its own step because the change applies at once.
 */
export default function TurnOffEstablishmentAiDialog({
  disabledIds,
  onClose,
  onTurnOff,
}: TurnOffEstablishmentAiDialogProps) {
  const { makeAuthorizedRequest } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<EstablishmentResponse[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [picked, setPicked] = useState<AiDisabledEstablishment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setError(null);
    try {
      const response = await listEstablishmentsAction(makeAuthorizedRequest, {
        search: query.trim() || undefined,
      });
      setResults(response.items ?? []);
    } catch (err) {
      setError(getErrorMessage(err, { fallback: copy.searchError }));
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirm = async () => {
    if (!picked || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onTurnOff(picked);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, { fallback: copy.error }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const goBack = () => {
    setPicked(null);
    setError(null);
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn("fixed inset-0 z-[60]", OVERLAY_CLASS)}
        />
        <Dialog.Popup
          className={cn(
            DIALOG_POPUP_CLASS,
            "z-[70] max-w-lg max-h-[90vh] overflow-hidden",
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-lg font-semibold text-foreground">
                {picked ? copy.confirmTitle(picked.name) : copy.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground">
                {picked ? copy.confirmDescription : copy.description}
              </Dialog.Description>
            </div>
            <Dialog.Close
              render={<button type="button" />}
              className="text-muted-foreground hover:text-foreground mt-0.5"
            >
              <X size={18} />
            </Dialog.Close>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {picked ? (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={goBack}>
                {copy.back}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isSubmitting}
                onClick={handleConfirm}
              >
                {isSubmitting ? copy.confirming : copy.confirm}
              </Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={copy.placeholder}
                  aria-label={copy.placeholder}
                  className="flex-1"
                  autoFocus
                />
                <Button
                  type="submit"
                  disabled={isSearching}
                  className="gap-1.5"
                >
                  {isSearching ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Search size={16} />
                  )}
                  {copy.search}
                </Button>
              </form>

              <div className="flex-1 overflow-y-auto flex flex-col gap-2 min-h-[140px] max-h-[340px]">
                {isSearching ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2
                      className="animate-spin text-muted-foreground"
                      size={24}
                    />
                  </div>
                ) : results === null ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {copy.hint}
                  </p>
                ) : results.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {copy.noResults}
                  </p>
                ) : (
                  results.map((est) => (
                    <div
                      key={est.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium text-foreground truncate">
                          {est.name}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          {formatEstablishmentLocation(est)}
                        </span>
                      </div>
                      {disabledIds.has(est.id) ? (
                        <span
                          className={cn(PILL_CLASS, TONE_PILL_CLASS.neutral)}
                        >
                          {copy.alreadyOff}
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="shrink-0"
                          aria-label={`${copy.pick} ${est.name}`}
                          onClick={() => {
                            setError(null);
                            setPicked({ id: est.id, name: est.name });
                          }}
                        >
                          {copy.pick}
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end">
                <Dialog.Close render={<Button type="button" variant="ghost" />}>
                  {copy.cancel}
                </Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

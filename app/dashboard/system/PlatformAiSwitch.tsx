"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSession } from "@/context/SessionContext";
import { SYSTEM_AI } from "@/constants/system";
import {
  DIALOG_POPUP_CLASS,
  OVERLAY_CLASS,
  PILL_CLASS,
  TONE_PILL_CLASS,
} from "@/constants/theme";
import { getErrorMessage } from "@/lib/errorMessages";
import { cn } from "@/lib/utils";

const copy = SYSTEM_AI.platform;
const HINT_ID = "platform-ai-superadmin-only";

type PlatformAiSwitchProps = {
  enabled: boolean;
  onChange: (enabled: boolean) => Promise<void>;
};

/**
 * The platform-wide AI switch. Every admin sees it, but only a superadmin can
 * use it: for anyone else the button stays disabled and says why, instead of
 * disappearing. Turning the AI off asks for confirmation; turning it on does
 * not.
 */
export default function PlatformAiSwitch({
  enabled,
  onChange,
}: PlatformAiSwitchProps) {
  const { can } = useSession();
  const canToggle = can("system.ai.togglePlatform");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply(next: boolean) {
    if (isSubmitting) return false;
    setIsSubmitting(true);
    setError(null);
    try {
      await onChange(next);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, { fallback: copy.error }));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleConfirmOpenChange(open: boolean) {
    setConfirmOpen(open);
    setError(null);
  }

  async function handleConfirm() {
    if (await apply(false)) setConfirmOpen(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{copy.title}</h3>
            <span
              className={cn(
                PILL_CLASS,
                TONE_PILL_CLASS[enabled ? "success" : "danger"],
              )}
            >
              {enabled ? SYSTEM_AI.status.on : SYSTEM_AI.status.off}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {enabled ? copy.onDescription : copy.offDescription}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!canToggle && (
            <span className={cn(PILL_CLASS, TONE_PILL_CLASS.neutral)}>
              {copy.superadminOnly}
            </span>
          )}
          {enabled ? (
            <Button
              type="button"
              variant="destructive"
              disabled={!canToggle}
              aria-describedby={canToggle ? undefined : HINT_ID}
              onClick={() => handleConfirmOpenChange(true)}
            >
              {copy.turnOff}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!canToggle || isSubmitting}
              aria-describedby={canToggle ? undefined : HINT_ID}
              onClick={() => void apply(true)}
            >
              {isSubmitting ? copy.turningOn : copy.turnOn}
            </Button>
          )}
        </div>
      </div>

      {!canToggle && (
        <p id={HINT_ID} className="text-xs text-muted-foreground">
          {copy.superadminOnlyHint}
        </p>
      )}

      {error && !confirmOpen && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Dialog.Root open={confirmOpen} onOpenChange={handleConfirmOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn("fixed inset-0 z-[60]", OVERLAY_CLASS)}
          />
          <Dialog.Popup className={cn(DIALOG_POPUP_CLASS, "z-[70] max-w-md")}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <Dialog.Title className="text-lg font-semibold">
                  {copy.confirm.title}
                </Dialog.Title>
                <Dialog.Description className="text-sm text-muted-foreground">
                  {copy.confirm.description}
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

            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="ghost" />}>
                {copy.confirm.cancel}
              </Dialog.Close>
              <Button
                type="button"
                variant="destructive"
                disabled={isSubmitting}
                onClick={handleConfirm}
              >
                {isSubmitting ? copy.confirm.confirming : copy.confirm.confirm}
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import {
  cleanupStorageAction,
  previewStorageCleanupAction,
} from "@/services/system.service";
import {
  StorageCleanupPreview,
  StorageCleanupResult,
  StorageCleanupTarget,
} from "@/types/system";
import {
  STORAGE_CLEANUP,
  STORAGE_EMPTY_CONFIRM_WORD,
  STORAGE_ERROR_MESSAGES,
} from "@/constants/system";
import { SELECT_CLASS } from "@/constants/common";
import {
  DIALOG_POPUP_CLASS,
  OVERLAY_CLASS,
  TONE_BANNER_CLASS,
} from "@/constants/theme";
import { formatBytes, formatCount, formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/errorMessages";
import { cn } from "@/lib/utils";

const copy = STORAGE_CLEANUP;

export type StorageEstablishmentOption = { id: string; label: string };

type Step = "filters" | "confirm" | "result";

type CleanupPreview = {
  target: StorageCleanupTarget;
  data: StorageCleanupPreview;
};

/** Mounted only while open, so every opening starts from scratch. */
type StorageCleanupDialogProps = {
  /**
   * `filtered` always needs a filter; `all` deletes every photo and asks to
   * type a word first. Keeping them apart means no path deletes everything by
   * leaving the filters empty: the backend wants `all: true` for that.
   */
  mode: "filtered" | "all";
  /** The establishments that have photos, for the filter. */
  establishments: StorageEstablishmentOption[];
  initialEstablishmentId?: string;
  onClose: () => void;
  /** After every cleanup, even a partial one: the usage has changed. */
  onCleaned: () => void;
};

/**
 * Irreversible, so in steps (issue #133, CA 3): choose the filters, see what
 * would be deleted and confirm, then the result. Retrying after a partial
 * cleanup previews again, so nothing is deleted without being confirmed.
 */
export default function StorageCleanupDialog({
  mode,
  establishments,
  initialEstablishmentId,
  onClose,
  onCleaned,
}: StorageCleanupDialogProps) {
  const { makeAuthorizedRequest } = useAuth();
  const isAll = mode === "all";
  const [step, setStep] = useState<Step>(isAll ? "confirm" : "filters");
  const [uploadedBefore, setUploadedBefore] = useState("");
  const [establishmentId, setEstablishmentId] = useState(
    initialEstablishmentId ?? "",
  );
  const [preview, setPreview] = useState<CleanupPreview | null>(null);
  const [result, setResult] = useState<StorageCleanupResult | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState<"preview" | "cleanup" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentTarget: StorageCleanupTarget = isAll
    ? "all"
    : {
        uploaded_before: uploadedBefore || undefined,
        establishment_id: establishmentId || undefined,
      };
  const hasFilter = Boolean(uploadedBefore || establishmentId);

  async function loadPreview(
    previewTarget: StorageCleanupTarget = currentTarget,
  ) {
    setBusy("preview");
    setError(null);
    try {
      const data = await previewStorageCleanupAction(
        makeAuthorizedRequest,
        previewTarget,
      );
      setPreview({ target: previewTarget, data });
      setStep("confirm");
    } catch (err) {
      setError(
        getErrorMessage(err, {
          overrides: STORAGE_ERROR_MESSAGES,
          fallback: copy.previewError,
        }),
      );
    } finally {
      setBusy(null);
    }
  }

  // Deleting everything has no filters to choose: straight to what it deletes.
  useEffect(() => {
    if (isAll) void loadPreview("all");
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runCleanup() {
    if (!preview) return;
    setBusy("cleanup");
    setError(null);
    try {
      setResult(
        await cleanupStorageAction(makeAuthorizedRequest, preview.target),
      );
      setStep("result");
      onCleaned();
    } catch (err) {
      setError(
        getErrorMessage(err, {
          overrides: STORAGE_ERROR_MESSAGES,
          fallback: copy.cleanupError,
        }),
      );
    } finally {
      setBusy(null);
    }
  }

  const canConfirm =
    preview !== null &&
    preview.data.photos > 0 &&
    (!isAll || typed.trim().toUpperCase() === STORAGE_EMPTY_CONFIRM_WORD) &&
    busy === null;

  const previewTarget = preview?.target;
  const previewEstablishmentLabel =
    previewTarget && previewTarget !== "all" && previewTarget.establishment_id
      ? establishments.find(({ id }) => id === previewTarget.establishment_id)
          ?.label
      : undefined;

  const appliedFilters =
    !previewTarget || previewTarget === "all"
      ? [copy.appliedFilters.all]
      : [
          previewTarget.uploaded_before &&
            copy.appliedFilters.uploadedBefore(
              formatDate(previewTarget.uploaded_before),
            ),
          previewEstablishmentLabel &&
            copy.appliedFilters.establishment(previewEstablishmentLabel),
        ].filter(Boolean);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => !open && busy === null && onClose()}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn("fixed inset-0 z-[60]", OVERLAY_CLASS)}
        />
        <Dialog.Popup className={cn(DIALOG_POPUP_CLASS, "z-[70] max-w-md")}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-lg font-semibold">
                {isAll ? copy.emptyTitle : copy.title}
              </Dialog.Title>
              {step === "filters" && (
                <Dialog.Description className="text-sm text-muted-foreground">
                  {copy.filtersDescription}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              render={<button type="button" />}
              disabled={busy !== null}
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

          {step === "filters" && (
            <>
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-sm">
                  {copy.uploadedBefore}
                  <Input
                    type="date"
                    value={uploadedBefore}
                    disabled={busy !== null}
                    onChange={(e) => setUploadedBefore(e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  {copy.establishment}
                  <select
                    value={establishmentId}
                    disabled={busy !== null}
                    onChange={(e) => setEstablishmentId(e.target.value)}
                    className={SELECT_CLASS}
                  >
                    <option value="">{copy.allEstablishments}</option>
                    {establishments.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {!hasFilter && (
                  <p className="text-xs text-muted-foreground">
                    {copy.needsFilter}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Dialog.Close render={<Button type="button" variant="ghost" />}>
                  {copy.cancel}
                </Dialog.Close>
                <Button
                  type="button"
                  disabled={!hasFilter || busy !== null}
                  onClick={() => void loadPreview()}
                >
                  {busy === "preview" ? copy.previewing : copy.preview}
                </Button>
              </div>
            </>
          )}

          {step === "confirm" && (
            <>
              {preview ? (
                <div className="flex flex-col gap-3 text-sm">
                  <ul className="list-disc pl-5 text-muted-foreground">
                    {appliedFilters.map((filter) => (
                      <li key={String(filter)}>{filter}</li>
                    ))}
                  </ul>
                  {preview.data.photos === 0 ? (
                    <p>{copy.nothingToDelete}</p>
                  ) : (
                    <div
                      className={cn(
                        "flex flex-col gap-1 rounded-md border px-3 py-2",
                        TONE_BANNER_CLASS.danger,
                      )}
                    >
                      <p className="font-medium">
                        {copy.summary(
                          formatCount(preview.data.photos),
                          formatBytes(preview.data.bytes),
                        )}
                      </p>
                      <p>{copy.keepsIntakes}</p>
                      <p>{copy.irreversible}</p>
                    </div>
                  )}
                  {isAll && preview.data.photos > 0 && (
                    <label className="flex flex-col gap-1">
                      {copy.typeToConfirm(STORAGE_EMPTY_CONFIRM_WORD)}
                      <Input
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        autoComplete="off"
                      />
                    </label>
                  )}
                </div>
              ) : (
                busy === "preview" && (
                  <p className="text-sm text-muted-foreground">
                    {copy.previewing}
                  </p>
                )
              )}
              <div className="flex justify-end gap-2">
                {isAll ? (
                  <Dialog.Close
                    render={<Button type="button" variant="ghost" />}
                    disabled={busy !== null}
                  >
                    {copy.cancel}
                  </Dialog.Close>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy !== null}
                    onClick={() => {
                      setError(null);
                      setStep("filters");
                    }}
                  >
                    {copy.back}
                  </Button>
                )}
                {isAll && !preview && error ? (
                  <Button type="button" onClick={() => void loadPreview()}>
                    {copy.retry}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={!canConfirm}
                    onClick={() => void runCleanup()}
                  >
                    {busy === "cleanup" ? copy.confirming : copy.confirm}
                  </Button>
                )}
              </div>
            </>
          )}

          {step === "result" && result && (
            <>
              <div className="flex flex-col gap-2 text-sm">
                <p>
                  {copy.result(
                    formatCount(result.photos),
                    formatBytes(result.bytes),
                  )}
                </p>
                {result.failed > 0 && (
                  <div
                    className={cn(
                      "rounded-md border px-3 py-2",
                      TONE_BANNER_CLASS.warning,
                    )}
                  >
                    {copy.failed(formatCount(result.failed))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Dialog.Close
                  render={<Button type="button" variant="ghost" />}
                  disabled={busy !== null}
                >
                  {copy.close}
                </Dialog.Close>
                {result.failed > 0 && (
                  <Button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      // What is left is previewed and confirmed again.
                      setResult(null);
                      setTyped("");
                      void loadPreview(preview?.target ?? currentTarget);
                    }}
                  >
                    {busy === "preview" ? copy.previewing : copy.retry}
                  </Button>
                )}
              </div>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

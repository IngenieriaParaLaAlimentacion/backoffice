"use client";

import { useState } from "react";
import { HardDrive, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/context/SessionContext";
import { useStorageUsage } from "@/hooks/useStorageUsage";
import { StorageEstablishmentUsage, StorageUsage } from "@/types/system";
import {
  STORAGE_DANGER_RATIO,
  STORAGE_WARNING_RATIO,
  SYSTEM_STORAGE,
} from "@/constants/system";
import {
  DATA_CLASS,
  PILL_CLASS,
  TONE_BANNER_CLASS,
  TONE_FILL_CLASS,
  TONE_PILL_CLASS,
  Tone,
} from "@/constants/theme";
import { formatBytes, formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import StorageCleanupDialog, {
  StorageEstablishmentOption,
} from "./StorageCleanupDialog";

const copy = SYSTEM_STORAGE;
const HEADING_ID = "system-section-storage";
const HINT_ID = "storage-empty-superadmin-only";

type OpenCleanup =
  | { mode: "filtered"; establishmentId?: string }
  | { mode: "all" }
  | null;

function usageTone(ratio: number): Tone {
  if (ratio >= STORAGE_DANGER_RATIO) return "danger";
  if (ratio >= STORAGE_WARNING_RATIO) return "warning";
  return "success";
}

/** A row's name: a deleted establishment keeps its id, unassigned photos have neither. */
function establishmentLabel({
  establishment_id,
  name,
}: StorageEstablishmentUsage) {
  if (name) return name;
  return establishment_id ? copy.deletedEstablishment : copy.noEstablishment;
}

function UsageBar({ usage }: { usage: StorageUsage }) {
  const ratio =
    usage.limit_bytes > 0 ? Math.min(1, usage.bytes / usage.limit_bytes) : 1;
  const percent = Math.round(ratio * 100);
  const tone = usageTone(ratio);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className={cn("font-semibold", DATA_CLASS)}>
          {copy.used(formatBytes(usage.bytes), formatBytes(usage.limit_bytes))}
        </span>
        <span className="text-xs text-muted-foreground">
          {copy.photos(formatCount(usage.photos))}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={copy.usedLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", TONE_FILL_CLASS[tone])}
          style={{ width: `${percent}%` }}
        />
      </div>
      {tone !== "success" && (
        <div
          className={cn(
            "rounded-md border px-3 py-2 text-sm",
            TONE_BANNER_CLASS[tone],
          )}
        >
          {copy.nearLimit}
        </div>
      )}
    </div>
  );
}

/**
 * The storage block of the Sistema screen (issue #133, CA 3): receipt photos
 * in the bucket and their cleanup. Any admin can clean with a filter; deleting
 * every photo is superadmin only, shown disabled to everyone else.
 */
export default function StorageSection() {
  const { can } = useSession();
  const canEmpty = can("system.storage.cleanAll");
  const { usage, isLoading, unavailable, error, refetch } = useStorageUsage();
  const [cleanup, setCleanup] = useState<OpenCleanup>(null);

  // A null id can't be filtered on: those photos are only reached by "Vaciar todo".
  const options: StorageEstablishmentOption[] = (
    usage?.by_establishment ?? []
  ).flatMap((row) =>
    row.establishment_id
      ? [{ id: row.establishment_id, label: establishmentLabel(row) }]
      : [],
  );

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-4 rounded-lg border border-border p-4 md:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <HardDrive size={18} className="text-muted-foreground" />
            <h2 id={HEADING_ID} className="text-base font-semibold">
              {copy.title}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">{copy.description}</p>
        </div>
        {usage && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCleanup({ mode: "filtered" })}
            >
              {copy.cleanup}
            </Button>
            {!canEmpty && (
              <span className={cn(PILL_CLASS, TONE_PILL_CLASS.neutral)}>
                {copy.superadminOnly}
              </span>
            )}
            <Button
              type="button"
              variant="destructive"
              disabled={!canEmpty}
              aria-describedby={canEmpty ? undefined : HINT_ID}
              onClick={() => setCleanup({ mode: "all" })}
            >
              {copy.emptyAll}
            </Button>
          </div>
        )}
      </div>

      {usage && !canEmpty && (
        <p id={HINT_ID} className="-mt-2 text-xs text-muted-foreground">
          {copy.superadminOnlyHint}
        </p>
      )}

      {usage ? (
        <>
          <UsageBar usage={usage} />

          {usage.by_establishment.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.empty}</p>
          ) : (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {copy.byEstablishment}
              </h3>
              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 text-left text-muted-foreground">
                      <th className="px-3 py-2 font-medium">
                        {copy.columns.establishment}
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        {copy.columns.photos}
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        {copy.columns.size}
                      </th>
                      <th className="w-px px-3 py-2">
                        <span className="sr-only">{copy.freeSpace}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {usage.by_establishment.map((row) => {
                      const label = establishmentLabel(row);
                      const id = row.establishment_id;
                      return (
                        <tr key={id ?? "none"}>
                          <td
                            className={cn(
                              "px-3 py-2",
                              !row.name && "italic text-muted-foreground",
                            )}
                          >
                            {label}
                          </td>
                          <td
                            className={cn("px-3 py-2 text-right", DATA_CLASS)}
                          >
                            {formatCount(row.photos)}
                          </td>
                          <td
                            className={cn("px-3 py-2 text-right", DATA_CLASS)}
                          >
                            {formatBytes(row.bytes)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {id && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                aria-label={copy.freeSpaceFor(label)}
                                onClick={() =>
                                  setCleanup({
                                    mode: "filtered",
                                    establishmentId: id,
                                  })
                                }
                              >
                                {copy.freeSpace}
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : unavailable || error ? (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm",
            unavailable ? TONE_BANNER_CLASS.warning : TONE_BANNER_CLASS.danger,
          )}
        >
          {unavailable ? copy.unavailable : error}
          <Button type="button" size="sm" variant="outline" onClick={refetch}>
            {copy.retry}
          </Button>
        </div>
      ) : (
        isLoading && (
          <div className="flex justify-center py-6">
            <Loader2 className="animate-spin text-muted-foreground" />
          </div>
        )
      )}

      {cleanup && (
        <StorageCleanupDialog
          mode={cleanup.mode}
          establishments={options}
          initialEstablishmentId={
            cleanup.mode === "filtered" ? cleanup.establishmentId : undefined
          }
          onClose={() => setCleanup(null)}
          onCleaned={refetch}
        />
      )}
    </section>
  );
}

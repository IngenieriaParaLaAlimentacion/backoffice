"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AiDisabledEstablishment } from "@/types/system";
import { SYSTEM_AI } from "@/constants/system";
import { getErrorMessage } from "@/lib/errorMessages";
import TurnOffEstablishmentAiDialog from "./TurnOffEstablishmentAiDialog";

const copy = SYSTEM_AI.establishments;

type DisabledEstablishmentsAiProps = {
  establishments: AiDisabledEstablishment[];
  platformEnabled: boolean;
  onChange: (
    establishment: AiDisabledEstablishment,
    enabled: boolean,
  ) => Promise<void>;
};

/**
 * The per-establishment AI switches, which admins and superadmins can both
 * use. The backend only lists the establishments that have it off, so that is
 * what is shown, with a way to turn one back on and another to turn one off.
 */
export default function DisabledEstablishmentsAi({
  establishments,
  platformEnabled,
  onChange,
}: DisabledEstablishmentsAiProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [turningOnId, setTurningOnId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const disabledIds = useMemo(
    () => new Set(establishments.map(({ id }) => id)),
    [establishments],
  );

  async function turnOn(establishment: AiDisabledEstablishment) {
    if (turningOnId) return;
    setTurningOnId(establishment.id);
    setError(null);
    try {
      await onChange(establishment, true);
    } catch (err) {
      setError(
        getErrorMessage(err, {
          fallback: copy.turnOnError(establishment.name),
        }),
      );
    } finally {
      setTurningOnId(null);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold">{copy.title}</h3>
          {!platformEnabled && establishments.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {copy.platformOffNote}
            </p>
          )}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start sm:self-auto"
          onClick={() => setDialogOpen(true)}
        >
          <Plus />
          {copy.add}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {establishments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{copy.empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {establishments.map((establishment) => (
            <li
              key={establishment.id}
              className="flex items-center justify-between gap-3 py-2"
            >
              <span className="text-sm truncate">{establishment.name}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="shrink-0"
                disabled={Boolean(turningOnId)}
                aria-label={`${copy.turnOn}: ${establishment.name}`}
                onClick={() => void turnOn(establishment)}
              >
                {turningOnId === establishment.id && (
                  <Loader2 className="animate-spin" />
                )}
                {copy.turnOn}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {dialogOpen && (
        <TurnOffEstablishmentAiDialog
          disabledIds={disabledIds}
          onClose={() => setDialogOpen(false)}
          onTurnOff={(establishment) => onChange(establishment, false)}
        />
      )}
    </div>
  );
}

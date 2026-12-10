"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiKey } from "@/hooks/useAiKey";
import { SYSTEM_AI_KEY } from "@/constants/system";
import { DATA_CLASS, TONE_BANNER_CLASS } from "@/constants/theme";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

const copy = SYSTEM_AI_KEY;

/** Spending of the OpenRouter key (issue #133, CA 2). */
export default function AiKeyCard() {
  const { key, isLoading, unavailable, error, refetch } = useAiKey();

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2">
        <KeyRound size={16} className="text-muted-foreground" />
        <h3 className="text-sm font-semibold">{copy.title}</h3>
      </div>

      {key ? (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {(
              [
                [copy.monthly, key.usage_monthly],
                [copy.daily, key.usage_daily],
                [copy.total, key.usage],
              ] as const
            ).map(([label, amount]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className={cn("text-base font-semibold", DATA_CLASS)}>
                  {formatUsd(amount)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">{copy.note}</p>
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
          <div className="flex justify-center py-4">
            <Loader2 className="animate-spin text-muted-foreground" />
          </div>
        )
      )}
    </div>
  );
}

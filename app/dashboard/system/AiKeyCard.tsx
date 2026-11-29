"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiKey } from "@/hooks/useAiKey";
import { AiKeyStatus } from "@/types/system";
import {
  AI_KEY_LIMIT_DANGER_RATIO,
  AI_KEY_LIMIT_WARNING_RATIO,
  SYSTEM_AI_KEY,
} from "@/constants/system";
import {
  DATA_CLASS,
  TONE_BANNER_CLASS,
  TONE_FILL_CLASS,
  Tone,
} from "@/constants/theme";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

const copy = SYSTEM_AI_KEY;

function limitTone(ratio: number): Tone {
  if (ratio >= AI_KEY_LIMIT_DANGER_RATIO) return "danger";
  if (ratio >= AI_KEY_LIMIT_WARNING_RATIO) return "warning";
  return "success";
}

/** How much of the key's limit is spent, with when it resets. */
function KeyLimit({ status }: { status: AiKeyStatus }) {
  const { limit, limit_remaining, limit_reset } = status;
  if (limit === null || limit_remaining === null)
    return <p className="text-xs text-muted-foreground">{copy.noLimit}</p>;

  // Display only: the bar's width needs a ratio, never shown as an amount.
  const limitAmount = Number(limit);
  const spent = Math.max(0, limitAmount - Number(limit_remaining));
  const ratio = limitAmount > 0 ? Math.min(1, spent / limitAmount) : 1;
  const percent = Math.round(ratio * 100);
  const reset =
    limit_reset === null ? copy.neverResets : copy.reset[limit_reset];

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className={DATA_CLASS}>
          {copy.limit(formatUsd(String(spent)), formatUsd(limit))}
        </span>
        <span className="text-xs text-muted-foreground">
          {copy.remaining(formatUsd(limit_remaining))}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={copy.limitLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full",
            TONE_FILL_CLASS[limitTone(ratio)],
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      {reset && <p className="text-xs text-muted-foreground">{reset}</p>}
    </div>
  );
}

/** Spending and limit of the OpenRouter key (issue #133, CA 2). */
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
          <KeyLimit status={key} />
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

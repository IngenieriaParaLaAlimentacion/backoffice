"use client";

import { Loader2, Mail, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMailStatus } from "@/hooks/useMailStatus";
import { MailErrorType, MailLastDelivery, MailStatus } from "@/types/system";
import { MAIL_ERROR_LABELS, SYSTEM_MAIL } from "@/constants/system";
import { NOT_AVAILABLE } from "@/constants/common";
import {
  DATA_CLASS,
  PILL_CLASS,
  TONE_BANNER_CLASS,
  TONE_PILL_CLASS,
  Tone,
} from "@/constants/theme";
import { formatTimestamp, formatTimestampTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const copy = SYSTEM_MAIL;
const HEADING_ID = "system-section-mail";

/** A type the backend adds later reads as "other", never as blank. */
const errorLabel = (type: MailErrorType | null) =>
  MAIL_ERROR_LABELS[type ?? "other"] ?? MAIL_ERROR_LABELS.other;

/** The overall badge: off by config, server reachable, or not. */
function overall({ enabled, check }: MailStatus): {
  tone: Tone;
  label: string;
  detail: string | null;
} | null {
  if (!enabled)
    return { tone: "neutral", label: copy.status.disabled, detail: null };
  if (!check) return null;
  if (check.reachable)
    return {
      tone: "success",
      label: copy.status.ok,
      detail: copy.checkedAt(formatTimestampTime(check.checked_at)),
    };
  return {
    tone: "danger",
    label: copy.status.down,
    detail: errorLabel(check.error_type),
  };
}

/** The two dates are independent: the more recent one is the current state. */
function failureIsLatest({
  last_success_at,
  last_failure_at,
}: MailLastDelivery) {
  if (!last_failure_at) return false;
  if (!last_success_at) return true;
  return Date.parse(last_failure_at) > Date.parse(last_success_at);
}

function LastDelivery({ delivery }: { delivery: MailLastDelivery }) {
  const { last_success_at, last_failure_at, last_failure_type } = delivery;
  const failureLatest = failureIsLatest(delivery);

  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-0.5 rounded-md border border-border px-3 py-2">
        <dt className="text-xs text-muted-foreground">{copy.lastSuccess}</dt>
        <dd className={cn("text-sm font-semibold", DATA_CLASS)}>
          {last_success_at ? formatTimestamp(last_success_at) : NOT_AVAILABLE}
        </dd>
      </div>
      <div
        className={cn(
          "flex flex-col gap-0.5 rounded-md border px-3 py-2",
          failureLatest ? TONE_BANNER_CLASS.danger : "border-border",
        )}
      >
        <dt
          className={cn(
            "text-xs",
            failureLatest ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {copy.lastFailure}
        </dt>
        <dd className="flex flex-col gap-0.5">
          <span className={cn("text-sm font-semibold", DATA_CLASS)}>
            {last_failure_at
              ? copy.failure(
                  formatTimestamp(last_failure_at),
                  errorLabel(last_failure_type),
                )
              : NOT_AVAILABLE}
          </span>
          {failureLatest && (
            <span className="text-xs">{copy.failureIsLatest}</span>
          )}
        </dd>
      </div>
    </dl>
  );
}

/**
 * The mail block of the Sistema screen: whether the platform can send email.
 * Opening the screen runs a live check of the mail server (up to ~10 s); after
 * that it only runs again from "Verificar ahora".
 */
export default function MailSection() {
  const { status, isLoading, checking, error, recheck } = useMailStatus();
  const badge = status && overall(status);

  return (
    <section
      aria-labelledby={HEADING_ID}
      aria-busy={checking}
      className="flex flex-col gap-4 rounded-lg border border-border p-4 md:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Mail size={18} className="text-muted-foreground" />
            <h2 id={HEADING_ID} className="text-base font-semibold">
              {copy.title}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">{copy.description}</p>
        </div>
        {status?.enabled && (
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            disabled={checking}
            onClick={recheck}
          >
            {checking ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            {checking ? copy.rechecking : copy.recheck}
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm",
            TONE_BANNER_CLASS.danger,
          )}
        >
          {error}
          {!status && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={checking}
              onClick={recheck}
            >
              {copy.retry}
            </Button>
          )}
        </div>
      )}

      {status ? (
        <>
          <div aria-live="polite" className="flex flex-col gap-1.5">
            {badge && (
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn(PILL_CLASS, TONE_PILL_CLASS[badge.tone])}>
                  {badge.label}
                </span>
                {badge.detail && (
                  <span
                    className={cn(
                      "text-sm",
                      badge.tone === "danger"
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {badge.detail}
                  </span>
                )}
              </div>
            )}
            {!status.enabled && (
              <p className="text-xs text-muted-foreground">
                {copy.disabledNote}
              </p>
            )}
          </div>
          <LastDelivery delivery={status.last_delivery} />
        </>
      ) : (
        isLoading && (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="animate-spin" />
            {copy.checking}
          </div>
        )
      )}
    </section>
  );
}

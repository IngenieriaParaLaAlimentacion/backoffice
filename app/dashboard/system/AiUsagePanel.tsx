"use client";

import { useState } from "react";
import { BarChart3, Loader2, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAiUsage } from "@/hooks/useAiUsage";
import {
  AiDisabledEstablishment,
  AiFeature,
  AiUsageParams,
  AiUsageTotals,
} from "@/types/system";
import { AI_FEATURE_LABELS, SYSTEM_AI_USAGE } from "@/constants/system";
import { SELECT_CLASS } from "@/constants/common";
import { DATA_CLASS, PILL_CLASS, TONE_PILL_CLASS } from "@/constants/theme";
import {
  argentineToday,
  formatCount,
  formatDate,
  formatUsd,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const copy = SYSTEM_AI_USAGE;
const FEATURES = Object.keys(AI_FEATURE_LABELS) as AiFeature[];

type UsageFilters = {
  /** "" leaves the bound to the backend's default (current month to today). */
  dateFrom: string;
  dateTo: string;
  feature: AiFeature | "";
  establishment: AiDisabledEstablishment | null;
};

const NO_FILTERS: UsageFilters = {
  dateFrom: "",
  dateTo: "",
  feature: "",
  establishment: null,
};

/** The period the backend applies to an empty bound: this month up to today. */
function defaultRange() {
  const today = argentineToday();
  return { from: `${today.slice(0, 8)}01`, to: today };
}

const toParams = (filters: UsageFilters): AiUsageParams => ({
  date_from: filters.dateFrom || undefined,
  date_to: filters.dateTo || undefined,
  feature: filters.feature || undefined,
  establishment_id: filters.establishment?.id,
});

const totalTokens = (row: AiUsageTotals) =>
  formatCount(row.prompt_tokens + row.completion_tokens);

const TH_CLASS = "px-3 py-2 font-medium";
const NUM_CLASS = cn("px-3 py-2 text-right", DATA_CLASS);

/** The numeric columns every breakdown table shares. */
function UsageCells({ row }: { row: AiUsageTotals }) {
  return (
    <>
      <td className={NUM_CLASS}>{formatCount(row.calls)}</td>
      <td className={NUM_CLASS}>{totalTokens(row)}</td>
      <td className={NUM_CLASS}>{formatUsd(row.cost)}</td>
    </>
  );
}

function UsageHeadCells() {
  return (
    <>
      <th className={cn(TH_CLASS, "text-right")}>{copy.columns.calls}</th>
      <th className={cn(TH_CLASS, "text-right")}>{copy.columns.tokens}</th>
      <th className={cn(TH_CLASS, "text-right")}>{copy.columns.cost}</th>
    </>
  );
}

/**
 * Recorded AI calls for a period (issue #133, CA 2): totals, and breakdowns by
 * feature and by establishment. Every filter applies to all three; clicking an
 * establishment narrows the panel to it.
 */
export default function AiUsagePanel() {
  const [filters, setFilters] = useState<UsageFilters>(NO_FILTERS);
  // The last valid filters: an inverted range is reported, never sent.
  const [params, setParams] = useState<AiUsageParams>({});
  const { usage, isLoading, error, refetch } = useAiUsage(params);

  // An empty bound shows the default the backend applies.
  const effectiveRange = (next: UsageFilters) => {
    const fallback = defaultRange();
    return {
      from: next.dateFrom || fallback.from,
      to: next.dateTo || fallback.to,
    };
  };
  const shown = effectiveRange(filters);
  const rangeError = shown.from > shown.to;

  function update(patch: Partial<UsageFilters>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    const { from, to } = effectiveRange(next);
    if (from > to) return;
    setParams(toParams(next));
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <BarChart3 size={16} className="text-muted-foreground" />
          <h3 className="text-sm font-semibold">{copy.title}</h3>
        </div>
        <p className="text-xs text-muted-foreground">{copy.description}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {copy.filters.from}
          <Input
            type="date"
            value={shown.from}
            onChange={(e) => update({ dateFrom: e.target.value })}
            className="w-40"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {copy.filters.to}
          <Input
            type="date"
            value={shown.to}
            onChange={(e) => update({ dateTo: e.target.value })}
            className="w-40"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {copy.filters.feature}
          <select
            value={filters.feature}
            onChange={(e) =>
              update({ feature: e.target.value as AiFeature | "" })
            }
            className={cn(SELECT_CLASS, "w-56 text-foreground")}
          >
            <option value="">{copy.filters.allFeatures}</option>
            {FEATURES.map((feature) => (
              <option key={feature} value={feature}>
                {AI_FEATURE_LABELS[feature]}
              </option>
            ))}
          </select>
        </label>
        {filters.establishment && (
          <span
            className={cn(
              PILL_CLASS,
              TONE_PILL_CLASS.neutral,
              "mb-1 inline-flex items-center gap-1 text-foreground",
            )}
          >
            {copy.filters.establishment}: {filters.establishment.name}
            <button
              type="button"
              aria-label={copy.filters.clearEstablishment}
              onClick={() => update({ establishment: null })}
              className="text-muted-foreground hover:text-foreground"
            >
              <X size={12} />
            </button>
          </span>
        )}
      </div>

      {rangeError && (
        <Alert variant="destructive">
          <AlertDescription>{copy.fromAfterToError}</AlertDescription>
        </Alert>
      )}

      {usage ? (
        <>
          <p className="text-xs text-muted-foreground">
            {copy.period(
              formatDate(usage.date_from),
              formatDate(usage.date_to),
            )}
          </p>

          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-0.5 rounded-md bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">
                {copy.totals.calls}
              </dt>
              <dd className={cn("text-lg font-semibold", DATA_CLASS)}>
                {formatCount(usage.calls)}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 rounded-md bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">
                {copy.totals.tokens}
              </dt>
              <dd className={cn("text-lg font-semibold", DATA_CLASS)}>
                {totalTokens(usage)}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {copy.totals.tokensDetail(
                  formatCount(usage.prompt_tokens),
                  formatCount(usage.completion_tokens),
                )}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 rounded-md bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">
                {copy.totals.cost}
              </dt>
              <dd className={cn("text-lg font-semibold", DATA_CLASS)}>
                {formatUsd(usage.cost)}
              </dd>
            </div>
          </dl>

          {usage.calls === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.empty}</p>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {copy.byFeature}
                </h4>
                <div className="overflow-x-auto rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 text-left text-muted-foreground">
                        <th className={TH_CLASS}>{copy.columns.feature}</th>
                        <UsageHeadCells />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {usage.by_feature.map((row) => (
                        <tr key={row.feature}>
                          <td className="px-3 py-2">
                            {AI_FEATURE_LABELS[row.feature] ?? row.feature}
                          </td>
                          <UsageCells row={row} />
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {copy.byEstablishment}
                </h4>
                <div className="overflow-x-auto rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 text-left text-muted-foreground">
                        <th className={TH_CLASS}>
                          {copy.columns.establishment}
                        </th>
                        <UsageHeadCells />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {usage.by_establishment.map((row) => {
                        const { establishment_id: id, name } = row;
                        return (
                          <tr key={id ?? "deleted"}>
                            <td className="px-3 py-2">
                              {id && name ? (
                                <button
                                  type="button"
                                  title={copy.filterByEstablishment(name)}
                                  onClick={() =>
                                    update({ establishment: { id, name } })
                                  }
                                  className="text-left font-medium text-accent-foreground hover:underline"
                                >
                                  {name}
                                </button>
                              ) : (
                                <span className="text-muted-foreground italic">
                                  {copy.deletedEstablishment}
                                </span>
                              )}
                            </td>
                            <UsageCells row={row} />
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      ) : error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            {error}
            <Button type="button" size="sm" variant="outline" onClick={refetch}>
              {copy.retry}
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        isLoading && (
          <div className="flex justify-center py-6">
            <Loader2 className="animate-spin text-muted-foreground" />
          </div>
        )
      )}
    </div>
  );
}

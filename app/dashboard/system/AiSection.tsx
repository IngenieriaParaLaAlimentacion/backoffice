"use client";

import { Loader2, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAiSwitches } from "@/hooks/useAiSwitches";
import { SYSTEM_AI } from "@/constants/system";
import PlatformAiSwitch from "./PlatformAiSwitch";
import DisabledEstablishmentsAi from "./DisabledEstablishmentsAi";
import AiKeyCard from "./AiKeyCard";
import AiUsagePanel from "./AiUsagePanel";

const HEADING_ID = "system-section-ai";

/**
 * The AI block of the Sistema screen (issue #133, CA 2): its two switches, the
 * OpenRouter key's spending and the recorded usage.
 */
export default function AiSection() {
  const { status, isLoading, error, refetch, setPlatform, setEstablishment } =
    useAiSwitches();

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-4 rounded-lg border border-border p-4 md:p-6"
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-muted-foreground" />
          <h2 id={HEADING_ID} className="text-base font-semibold">
            {SYSTEM_AI.title}
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">{SYSTEM_AI.description}</p>
      </div>

      {status ? (
        <>
          <PlatformAiSwitch enabled={status.enabled} onChange={setPlatform} />
          <DisabledEstablishmentsAi
            establishments={status.disabled_establishments}
            platformEnabled={status.enabled}
            onChange={setEstablishment}
          />
          <p className="text-xs text-muted-foreground">
            {SYSTEM_AI.unaffected}
          </p>
        </>
      ) : error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            {error}
            <Button type="button" size="sm" variant="outline" onClick={refetch}>
              {SYSTEM_AI.retry}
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

      {/* Independent of the switches: each loads, and fails, on its own. */}
      <AiKeyCard />
      <AiUsagePanel />
    </section>
  );
}

"use client";

import RequirePermission from "@/components/RequirePermission";
import AiSection from "./AiSection";
import MailSection from "./MailSection";
import StorageSection from "./StorageSection";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SYSTEM_PAGE, SYSTEM_SECTIONS } from "@/constants/system";
import {
  PILL_CLASS,
  TONE_BANNER_CLASS,
  TONE_PILL_CLASS,
} from "@/constants/theme";

/**
 * The "Sistema" screen (issue #133). The AI, storage and mail blocks are wired
 * to the backend's `/admin/ai`, `/admin/storage` and `/admin/mail` APIs; the
 * database section is still an outline that gets its data once the rest of the
 * `/admin` system API (backend#238) is published.
 */
function SystemPage() {
  return (
    <Card className="flex-1 p-4 md:p-8 flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{SYSTEM_PAGE.title}</h1>
        <p className="text-muted-foreground text-sm">{SYSTEM_PAGE.subtitle}</p>
      </div>

      <Separator />

      <AiSection />

      <StorageSection />

      <MailSection />

      <div
        className={`rounded-md border px-4 py-3 text-sm ${TONE_BANNER_CLASS.neutral}`}
      >
        {SYSTEM_PAGE.pendingNotice}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SYSTEM_SECTIONS.map(({ key, title, description, icon: Icon }) => (
          <section
            key={key}
            aria-labelledby={`system-section-${key}`}
            className="flex flex-col gap-3 rounded-lg border border-border p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Icon size={18} className="text-muted-foreground" />
                <h2
                  id={`system-section-${key}`}
                  className="text-base font-semibold"
                >
                  {title}
                </h2>
              </div>
              <span className={`${PILL_CLASS} ${TONE_PILL_CLASS.neutral}`}>
                {SYSTEM_PAGE.comingSoon}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{description}</p>
          </section>
        ))}
      </div>
    </Card>
  );
}

export default function SystemPageRoute() {
  return (
    <RequirePermission permission="system.view">
      <SystemPage />
    </RequirePermission>
  );
}

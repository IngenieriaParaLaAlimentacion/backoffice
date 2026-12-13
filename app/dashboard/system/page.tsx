"use client";

import RequirePermission from "@/components/RequirePermission";
import AiSection from "./AiSection";
import MailSection from "./MailSection";
import StorageSection from "./StorageSection";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SYSTEM_PAGE } from "@/constants/system";

/**
 * The "Sistema" screen (issue #133): the AI, storage and mail blocks, wired to
 * the backend's `/admin/ai`, `/admin/storage` and `/admin/mail` APIs.
 */
function SystemPage() {
  return (
    <div className="flex flex-1 p-4">
      <Card className="flex-1 p-4 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold">{SYSTEM_PAGE.title}</h1>
          <p className="text-muted-foreground text-sm">
            {SYSTEM_PAGE.subtitle}
          </p>
        </div>

        <Separator />

        <AiSection />

        <StorageSection />

        <MailSection />
      </Card>
    </div>
  );
}

export default function SystemPageRoute() {
  return (
    <RequirePermission permission="system.view">
      <SystemPage />
    </RequirePermission>
  );
}

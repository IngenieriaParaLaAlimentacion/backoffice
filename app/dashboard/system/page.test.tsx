import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SystemPageRoute from "./page";
import { renderWithProviders } from "@/test-utils";
import { server } from "@/mocks/server";
import {
  SYSTEM_AI,
  SYSTEM_MAIL,
  SYSTEM_PAGE,
  SYSTEM_SECTIONS,
  SYSTEM_STORAGE,
} from "@/constants/system";
import { FORBIDDEN_SCREEN } from "@/constants/permissions";
import { MOCK_ESTABLISHMENTS } from "@/mocks/fixtures/establishment";
import { DEFAULT_AI_STATUS } from "@/mocks/fixtures/system";
import {
  makeGetAiStatusHandler,
  makeSetEstablishmentAiHandler,
  makeSetPlatformAiHandler,
} from "@/mocks/handlers/system";
import { UpdateAiRequest } from "@/types/system";

const DISABLED = DEFAULT_AI_STATUS.disabled_establishments[0];

const aiSection = () => screen.findByRole("region", { name: SYSTEM_AI.title });

describe("SystemPage", () => {
  beforeEach(() => localStorage.clear());

  it.each(["admin", "superadmin"] as const)(
    "shows %s every section of the screen",
    async (role) => {
      await renderWithProviders(<SystemPageRoute />, { role });

      expect(
        screen.getByRole("heading", { level: 1, name: SYSTEM_PAGE.title }),
      ).toBeInTheDocument();
      expect(await aiSection()).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: SYSTEM_STORAGE.title }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: SYSTEM_MAIL.title }),
      ).toBeInTheDocument();
      for (const section of SYSTEM_SECTIONS) {
        expect(
          screen.getByRole("region", { name: section.title }),
        ).toBeInTheDocument();
      }
    },
  );

  // CA 1: analysts and field workers can't reach it by typing the URL.
  it.each(["analyst", "field_worker"] as const)(
    "shows %s the forbidden screen instead",
    async (role) => {
      await renderWithProviders(<SystemPageRoute />, { role });

      expect(screen.getByText(FORBIDDEN_SCREEN.title)).toBeInTheDocument();
      expect(screen.queryByText(SYSTEM_PAGE.title)).not.toBeInTheDocument();
    },
  );
});

describe("AI section", () => {
  beforeEach(() => localStorage.clear());

  it("shows the platform switch and the establishments with AI off", async () => {
    await renderWithProviders(<SystemPageRoute />, { role: "superadmin" });
    const section = await aiSection();

    expect(
      await within(section).findByText(SYSTEM_AI.status.on),
    ).toBeInTheDocument();
    expect(within(section).getByText(DISABLED.name)).toBeInTheDocument();
  });

  it("shows an admin the platform switch disabled, saying it is superadmin only", async () => {
    await renderWithProviders(<SystemPageRoute />, { role: "admin" });
    const section = await aiSection();

    const button = await within(section).findByRole("button", {
      name: SYSTEM_AI.platform.turnOff,
    });
    expect(button).toBeDisabled();
    expect(
      within(section).getByText(SYSTEM_AI.platform.superadminOnly),
    ).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription(
      SYSTEM_AI.platform.superadminOnlyHint,
    );
  });

  it("asks a superadmin to confirm before turning the platform AI off", async () => {
    const bodies: UpdateAiRequest[] = [];
    server.use(
      makeSetPlatformAiHandler({
        onRequest: async (request) => {
          bodies.push(await request.json());
        },
      }),
    );
    await renderWithProviders(<SystemPageRoute />, { role: "superadmin" });
    const section = await aiSection();

    await userEvent.click(
      await within(section).findByRole("button", {
        name: SYSTEM_AI.platform.turnOff,
      }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: SYSTEM_AI.platform.confirm.title,
    });
    expect(bodies).toHaveLength(0);

    await userEvent.click(
      within(dialog).getByRole("button", {
        name: SYSTEM_AI.platform.confirm.confirm,
      }),
    );

    await waitFor(() =>
      expect(within(section).getByText(SYSTEM_AI.status.off)).toBeVisible(),
    );
    expect(bodies).toEqual([{ enabled: false }]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("turns the platform AI back on without asking", async () => {
    server.use(makeGetAiStatusHandler({ data: { enabled: false } }));
    await renderWithProviders(<SystemPageRoute />, { role: "superadmin" });
    const section = await aiSection();

    await userEvent.click(
      await within(section).findByRole("button", {
        name: SYSTEM_AI.platform.turnOn,
      }),
    );

    await waitFor(() =>
      expect(within(section).getByText(SYSTEM_AI.status.on)).toBeVisible(),
    );
  });

  it("keeps the dialog open with the error when turning the AI off fails", async () => {
    server.use(makeSetPlatformAiHandler({ status: 500 }));
    await renderWithProviders(<SystemPageRoute />, { role: "superadmin" });
    const section = await aiSection();

    await userEvent.click(
      await within(section).findByRole("button", {
        name: SYSTEM_AI.platform.turnOff,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: SYSTEM_AI.platform.confirm.confirm,
      }),
    );

    expect(
      await within(dialog).findByText(SYSTEM_AI.platform.error),
    ).toBeInTheDocument();
    expect(within(section).getByText(SYSTEM_AI.status.on)).toBeVisible();
  });

  it("lets an admin turn an establishment's AI back on", async () => {
    await renderWithProviders(<SystemPageRoute />, { role: "admin" });
    const section = await aiSection();

    await userEvent.click(
      await within(section).findByRole("button", {
        name: `${SYSTEM_AI.establishments.turnOn}: ${DISABLED.name}`,
      }),
    );

    expect(
      await within(section).findByText(SYSTEM_AI.establishments.empty),
    ).toBeInTheDocument();
  });

  it("lets an admin turn an establishment's AI off after confirming", async () => {
    const target = MOCK_ESTABLISHMENTS[0];
    const calls: string[] = [];
    server.use(
      makeSetEstablishmentAiHandler({
        onRequest: (request) => {
          calls.push(new URL(request.url).pathname);
        },
      }),
    );
    await renderWithProviders(<SystemPageRoute />, { role: "admin" });
    const section = await aiSection();

    await userEvent.click(
      await within(section).findByRole("button", {
        name: SYSTEM_AI.establishments.add,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: SYSTEM_AI.turnOffDialog.search,
      }),
    );
    // Already off: listed, not offered again.
    expect(
      await within(dialog).findByText(SYSTEM_AI.turnOffDialog.alreadyOff),
    ).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", {
        name: `${SYSTEM_AI.turnOffDialog.pick} ${target.name}`,
      }),
    );
    expect(
      await within(dialog).findByText(
        SYSTEM_AI.turnOffDialog.confirmTitle(target.name),
      ),
    ).toBeInTheDocument();
    expect(calls).toHaveLength(0);

    await userEvent.click(
      within(dialog).getByRole("button", {
        name: SYSTEM_AI.turnOffDialog.confirm,
      }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      within(section).getByRole("button", {
        name: `${SYSTEM_AI.establishments.turnOn}: ${target.name}`,
      }),
    ).toBeInTheDocument();
    expect(calls).toEqual([`/api/v1/admin/establishments/${target.id}/ai`]);
  });

  it("offers a retry when the status can't be loaded", async () => {
    server.use(makeGetAiStatusHandler({ status: 500 }));
    await renderWithProviders(<SystemPageRoute />, { role: "admin" });
    const section = await aiSection();

    expect(
      await within(section).findByText(SYSTEM_AI.loadError),
    ).toBeInTheDocument();
    expect(
      within(section).getByRole("button", { name: SYSTEM_AI.retry }),
    ).toBeInTheDocument();
  });
});

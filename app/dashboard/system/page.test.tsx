import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import SystemPageRoute from "./page";
import { renderWithProviders } from "@/test-utils";
import { SYSTEM_PAGE, SYSTEM_SECTIONS } from "@/constants/system";
import { FORBIDDEN_SCREEN } from "@/constants/permissions";

describe("SystemPage", () => {
  beforeEach(() => localStorage.clear());

  it.each(["admin", "superadmin"] as const)(
    "shows %s every section of the screen",
    async (role) => {
      await renderWithProviders(<SystemPageRoute />, { role });

      expect(
        screen.getByRole("heading", { level: 1, name: SYSTEM_PAGE.title }),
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

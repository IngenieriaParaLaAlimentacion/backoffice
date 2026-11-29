import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MailSection from "./MailSection";
import { renderWithProviders } from "@/test-utils";
import { server } from "@/mocks/server";
import { makeGetMailStatusHandler } from "@/mocks/handlers/system";
import { MAIL_ERROR_LABELS, SYSTEM_MAIL } from "@/constants/system";
import { MailErrorType } from "@/types/system";
import { NOT_AVAILABLE } from "@/constants/common";

const copy = SYSTEM_MAIL;

describe("MailSection", () => {
  beforeEach(() => localStorage.clear());

  it("shows the server as OK with when it was checked, in Argentine time", async () => {
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findByText(copy.status.ok)).toBeInTheDocument();
    // 23:05 UTC is 20:05 in Argentina.
    expect(screen.getByText(copy.checkedAt("20:05"))).toBeInTheDocument();
  });

  it("shows the last success and the last failure with its reason", async () => {
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findByText("29/11/2026 17:01")).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.failure("28/11/2026 11:30", MAIL_ERROR_LABELS.timeout),
      ),
    ).toBeInTheDocument();
    // The failure is older than the success: not flagged.
    expect(screen.queryByText(copy.failureIsLatest)).not.toBeInTheDocument();
  });

  it("flags the failure when it is more recent than the last success", async () => {
    server.use(
      makeGetMailStatusHandler({
        data: {
          last_delivery: {
            last_success_at: "2026-11-28T14:30:00Z",
            last_failure_at: "2026-11-29T20:01:00Z",
            last_failure_type: "rejected",
          },
        },
      }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findByText(copy.failureIsLatest)).toBeInTheDocument();
  });

  it("names a failure type it doesn't know as other", async () => {
    server.use(
      makeGetMailStatusHandler({
        data: {
          last_delivery: {
            last_success_at: null,
            last_failure_at: "2026-11-28T14:30:00Z",
            last_failure_type: "tls" as MailErrorType,
          },
        },
      }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(
      await screen.findByText(
        copy.failure("28/11/2026 11:30", MAIL_ERROR_LABELS.other),
      ),
    ).toBeInTheDocument();
  });

  it("shows a dash for deliveries that never happened", async () => {
    server.use(
      makeGetMailStatusHandler({
        data: {
          last_delivery: {
            last_success_at: null,
            last_failure_at: null,
            last_failure_type: null,
          },
        },
      }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findAllByText(NOT_AVAILABLE)).toHaveLength(2);
    expect(screen.queryByText(copy.failureIsLatest)).not.toBeInTheDocument();
  });

  it("shows an unreachable server, a 200, with the reason", async () => {
    server.use(
      makeGetMailStatusHandler({
        data: {
          check: {
            reachable: false,
            checked_at: "2026-11-29T23:05:12Z",
            error_type: "authentication",
          },
        },
      }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findByText(copy.status.down)).toBeInTheDocument();
    expect(
      screen.getByText(MAIL_ERROR_LABELS.authentication),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says email is off in the config, with no check to re-run", async () => {
    server.use(
      makeGetMailStatusHandler({ data: { enabled: false, check: null } }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findByText(copy.status.disabled)).toBeInTheDocument();
    expect(screen.getByText(copy.disabledNote)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: copy.recheck }),
    ).not.toBeInTheDocument();
  });

  it("checks the server again on Verificar ahora", async () => {
    let requests = 0;
    server.use(
      makeGetMailStatusHandler({
        onRequest: () => {
          requests += 1;
        },
      }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });
    const button = await screen.findByRole("button", { name: copy.recheck });
    expect(requests).toBe(1);

    await userEvent.click(button);

    expect(
      await screen.findByRole("button", { name: copy.recheck }),
    ).toBeEnabled();
    expect(requests).toBe(2);
  });

  it("shows a load error with a retry", async () => {
    server.use(
      makeGetMailStatusHandler({ status: 500, error: { detail: "x" } }),
    );
    await renderWithProviders(<MailSection />, { role: "admin" });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: copy.retry }),
    ).toBeInTheDocument();
  });
});

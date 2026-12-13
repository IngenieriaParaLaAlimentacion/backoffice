import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StorageSection from "./StorageSection";
import { renderWithProviders } from "@/test-utils";
import { server } from "@/mocks/server";
import {
  makeGetStorageUsageHandler,
  makeStorageCleanupHandler,
  makeStorageCleanupPreviewHandler,
} from "@/mocks/handlers/system";
import { DEFAULT_STORAGE_USAGE } from "@/mocks/fixtures/system";
import { MOCK_ESTABLISHMENTS } from "@/mocks/fixtures/establishment";
import {
  STORAGE_CLEANUP,
  STORAGE_EMPTY_CONFIRM_WORD,
  SYSTEM_STORAGE,
} from "@/constants/system";
import { ERROR_TYPES } from "@/lib/apiError";
import { StorageCleanupRequest } from "@/types/system";

const GB = 1024 ** 3;

/** Records the query of every preview and the body of every cleanup. */
function captureCleanup(failed = 0) {
  const previews: URLSearchParams[] = [];
  const cleanups: StorageCleanupRequest[] = [];
  server.use(
    makeStorageCleanupPreviewHandler({
      onRequest: (request) => {
        previews.push(new URL(request.url).searchParams);
      },
    }),
    makeStorageCleanupHandler({
      data: { failed },
      onRequest: async (request) => {
        cleanups.push(await request.json());
      },
    }),
  );
  return { previews, cleanups };
}

describe("StorageSection", () => {
  beforeEach(() => localStorage.clear());

  it("shows the space used against the plan and the photos by establishment", async () => {
    await renderWithProviders(<StorageSection />, { role: "admin" });

    expect(
      await screen.findByText(SYSTEM_STORAGE.used("700 MB", "10 GB")),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: SYSTEM_STORAGE.usedLabel }),
    ).toHaveAttribute("aria-valuenow", "7");
    expect(
      screen.queryByText(SYSTEM_STORAGE.nearLimit),
    ).not.toBeInTheDocument();

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent(MOCK_ESTABLISHMENTS[0].name);
    expect(rows[2]).toHaveTextContent(SYSTEM_STORAGE.deletedEstablishment);
    expect(rows[3]).toHaveTextContent(SYSTEM_STORAGE.noEstablishment);
    // Photos under no establishment can't be filtered on.
    expect(within(rows[2]).getByRole("button")).toBeInTheDocument();
    expect(within(rows[3]).queryByRole("button")).not.toBeInTheDocument();
  });

  it("warns when the storage is close to the limit", async () => {
    server.use(makeGetStorageUsageHandler({ data: { bytes: 8.5 * GB } }));
    await renderWithProviders(<StorageSection />, { role: "admin" });

    expect(
      await screen.findByText(SYSTEM_STORAGE.nearLimit),
    ).toBeInTheDocument();
  });

  it("says the bucket can't be reached on a 503, with a retry", async () => {
    server.use(
      makeGetStorageUsageHandler({
        status: 503,
        error: { type: ERROR_TYPES.STORAGE_UNAVAILABLE, detail: "x" },
      }),
    );
    await renderWithProviders(<StorageSection />, { role: "admin" });

    expect(
      await screen.findByText(SYSTEM_STORAGE.unavailable),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: SYSTEM_STORAGE.retry }),
    ).toBeInTheDocument();
  });

  it("frees an establishment's space after previewing and confirming", async () => {
    const { previews, cleanups } = captureCleanup();
    const target = DEFAULT_STORAGE_USAGE.by_establishment[1];
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", {
        name: SYSTEM_STORAGE.freeSpaceFor(target.name!),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.preview }),
    );

    expect(
      await within(dialog).findByText(STORAGE_CLEANUP.summary("480", "220 MB")),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(STORAGE_CLEANUP.keepsIntakes),
    ).toBeVisible();
    expect(
      within(dialog).getByText(STORAGE_CLEANUP.irreversible),
    ).toBeVisible();
    expect(previews[0].get("establishment_id")).toBe(target.establishment_id);
    expect(cleanups).toHaveLength(0);

    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.confirm }),
    );

    expect(
      await within(dialog).findByText(STORAGE_CLEANUP.result("480", "220 MB")),
    ).toBeInTheDocument();
    expect(cleanups).toEqual([{ establishment_id: target.establishment_id }]);
  });

  it("needs a filter before previewing, and sends the chosen date", async () => {
    const { previews, cleanups } = captureCleanup();
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", { name: SYSTEM_STORAGE.cleanup }),
    );
    const dialog = await screen.findByRole("dialog");
    const preview = within(dialog).getByRole("button", {
      name: STORAGE_CLEANUP.preview,
    });
    // Deleting everything has its own path, never an empty filter.
    expect(preview).toBeDisabled();

    fireEvent.change(
      within(dialog).getByLabelText(STORAGE_CLEANUP.uploadedBefore),
      {
        target: { value: "2026-06-01" },
      },
    );
    await userEvent.click(preview);
    await userEvent.click(
      await within(dialog).findByRole("button", {
        name: STORAGE_CLEANUP.confirm,
      }),
    );

    await waitFor(() =>
      expect(cleanups).toEqual([{ uploaded_before: "2026-06-01" }]),
    );
    expect(previews[0].toString()).toBe("uploaded_before=2026-06-01");
  });

  it("confirms with the previewed filter even if inputs change while previewing", async () => {
    let releasePreview!: () => void;
    const previewReady = new Promise<void>((resolve) => {
      releasePreview = resolve;
    });
    const cleanups: StorageCleanupRequest[] = [];
    server.use(
      makeStorageCleanupPreviewHandler({
        onRequest: () => previewReady,
      }),
      makeStorageCleanupHandler({
        onRequest: async (request) => {
          cleanups.push(await request.json());
        },
      }),
    );

    const first = DEFAULT_STORAGE_USAGE.by_establishment[0];
    const second = DEFAULT_STORAGE_USAGE.by_establishment[1];
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", {
        name: SYSTEM_STORAGE.freeSpaceFor(first.name!),
      }),
    );
    const dialog = await screen.findByRole("dialog");

    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.preview }),
    );
    // Change both filters while the preview request is still in flight.
    fireEvent.change(
      within(dialog).getByLabelText(STORAGE_CLEANUP.uploadedBefore),
      { target: { value: "2026-06-01" } },
    );
    fireEvent.change(
      within(dialog).getByLabelText(STORAGE_CLEANUP.establishment),
      { target: { value: second.establishment_id } },
    );

    releasePreview();

    const confirm = await within(dialog).findByRole("button", {
      name: STORAGE_CLEANUP.confirm,
    });
    expect(
      within(dialog).getByText(
        STORAGE_CLEANUP.appliedFilters.establishment(first.name!),
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(
        STORAGE_CLEANUP.appliedFilters.establishment(second.name!),
      ),
    ).not.toBeInTheDocument();

    await userEvent.click(confirm);

    await waitFor(() =>
      expect(cleanups).toEqual([{ establishment_id: first.establishment_id }]),
    );
  });

  it("previews again before retrying the photos that could not be deleted", async () => {
    const { previews, cleanups } = captureCleanup(2);
    const target = DEFAULT_STORAGE_USAGE.by_establishment[0];
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", {
        name: SYSTEM_STORAGE.freeSpaceFor(target.name!),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.preview }),
    );
    await userEvent.click(
      await within(dialog).findByRole("button", {
        name: STORAGE_CLEANUP.confirm,
      }),
    );

    expect(
      await within(dialog).findByText(STORAGE_CLEANUP.failed("2")),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.retry }),
    );

    // Nothing deleted until what is left is confirmed again.
    const confirm = await within(dialog).findByRole("button", {
      name: STORAGE_CLEANUP.confirm,
    });
    expect(previews).toHaveLength(2);
    expect(cleanups).toHaveLength(1);
    await userEvent.click(confirm);
    await waitFor(() => expect(cleanups).toHaveLength(2));
    expect(cleanups[1]).toEqual(cleanups[0]);
  });

  it("keeps the partial result and retry button if the retry preview fails", async () => {
    const { previews } = captureCleanup(2);
    const target = DEFAULT_STORAGE_USAGE.by_establishment[0];
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", {
        name: SYSTEM_STORAGE.freeSpaceFor(target.name!),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.preview }),
    );
    await userEvent.click(
      await within(dialog).findByRole("button", {
        name: STORAGE_CLEANUP.confirm,
      }),
    );

    expect(
      await within(dialog).findByText(STORAGE_CLEANUP.failed("2")),
    ).toBeInTheDocument();

    server.use(
      makeStorageCleanupPreviewHandler({
        status: 503,
        error: { type: ERROR_TYPES.STORAGE_UNAVAILABLE, detail: "x" },
        once: true,
      }),
    );

    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.retry }),
    );

    expect(
      await within(dialog).findByText(SYSTEM_STORAGE.unavailable),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(STORAGE_CLEANUP.result("480", "220 MB")),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(STORAGE_CLEANUP.failed("2")),
    ).toBeInTheDocument();

    const retry = within(dialog).getByRole("button", {
      name: STORAGE_CLEANUP.retry,
    });
    expect(retry).toBeEnabled();

    await userEvent.click(retry);
    expect(
      await within(dialog).findByRole("button", {
        name: STORAGE_CLEANUP.confirm,
      }),
    ).toBeInTheDocument();
    expect(previews).toHaveLength(2);
  });

  it("makes an admin type a word before deleting every photo", async () => {
    const { previews, cleanups } = captureCleanup();
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", { name: SYSTEM_STORAGE.emptyAll }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText(STORAGE_CLEANUP.summary("480", "220 MB")),
    ).toBeInTheDocument();
    expect(previews[0].toString()).toBe("");

    const confirm = within(dialog).getByRole("button", {
      name: STORAGE_CLEANUP.confirm,
    });
    expect(confirm).toBeDisabled();
    await userEvent.type(
      within(dialog).getByLabelText(
        STORAGE_CLEANUP.typeToConfirm(STORAGE_EMPTY_CONFIRM_WORD),
      ),
      STORAGE_EMPTY_CONFIRM_WORD,
    );
    await userEvent.click(confirm);

    await waitFor(() => expect(cleanups).toEqual([{ all: true }]));
  });

  it("keeps the dialog open with the error when the bucket can't be reached", async () => {
    server.use(
      makeStorageCleanupPreviewHandler({
        status: 503,
        error: { type: ERROR_TYPES.STORAGE_UNAVAILABLE, detail: "x" },
      }),
    );
    const target = DEFAULT_STORAGE_USAGE.by_establishment[0];
    await renderWithProviders(<StorageSection />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", {
        name: SYSTEM_STORAGE.freeSpaceFor(target.name!),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: STORAGE_CLEANUP.preview }),
    );

    expect(
      await within(dialog).findByText(SYSTEM_STORAGE.unavailable),
    ).toBeInTheDocument();
  });
});

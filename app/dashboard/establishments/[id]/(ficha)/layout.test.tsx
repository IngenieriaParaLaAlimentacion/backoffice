import { expect, it, vi } from "vitest";
import { renderWithProviders, screen, waitFor } from "@/test-utils";
import { MOCK_ESTABLISHMENTS } from "@/mocks/fixtures/establishment";
import EstablishmentLayout from "./layout";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/establishments",
  useRouter: () => ({ back: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const { id, name } = MOCK_ESTABLISHMENTS[0];
// Already settled, so `use(params)` reads it without suspending.
const params = Object.assign(Promise.resolve({ id }), {
  status: "fulfilled",
  value: { id },
});

it("opens the establishment at its top once it has loaded", async () => {
  const main = document.body.appendChild(document.createElement("main"));
  // Stands in for the router scrolling down to the tab content.
  main.scrollTop = 300;

  try {
    await renderWithProviders(
      <EstablishmentLayout params={params}>
        <p>contenido</p>
      </EstablishmentLayout>,
      { container: main },
    );

    expect(await screen.findByRole("heading", { name })).toBeInTheDocument();
    await waitFor(() => expect(main.scrollTop).toBe(0));
  } finally {
    main.remove();
  }
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Providers } from "@/components/providers";
import { DataExplorer } from "@/features/data-explorer";
import { defaultCity } from "@/lib/api";

const cities = [
  defaultCity,
  ...["Ohio", "Texas"].map((region) => ({
    ...defaultCity,
    id: region,
    name: "London",
    country: "United States",
    administrative_region: region,
  })),
];

function openExplorer() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/cities") return Response.json({ cities });
      if (url === "/api/data/coverage") {
        return Response.json({
          cities: cities.map((city) => ({ city, records: 1, missing_pm25: 0 })),
        });
      }
      return Response.json({
        records: [{ timestamp: "2026-12-10T08:00:00Z", pm25: 42.5 }],
      });
    }),
  );
  render(
    <Providers>
      <DataExplorer />
    </Providers>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("identifies cities by region and country in both the picker and coverage table", async () => {
  openExplorer();
  const picker = screen.getByLabelText("Data city");
  for (const region of ["Ohio", "Texas"]) {
    const name = `London, ${region}, United States`;
    expect(await within(picker).findByRole("option", { name })).toHaveValue(
      region,
    );
    expect(await screen.findByRole("cell", { name })).toBeVisible();
  }
  fireEvent.change(picker, { target: { value: "Texas" } });
  expect(
    await screen.findByText(/London, Texas, United States · all pollutant/),
  ).toBeVisible();
});

it("distinguishes a reversed range from a valid empty range and recovers when corrected", async () => {
  openExplorer();
  const start = screen.getByLabelText("Filter records from date UTC");
  const end = screen.getByLabelText("Filter records to date UTC");
  const set = (input: HTMLElement, value: string) =>
    fireEvent.change(input, { target: { value } });
  expect(await screen.findByRole("cell", { name: "42.5" })).toBeVisible();
  set(start, "2026-12-10");
  set(end, "2026-12-09");
  expect(end).toHaveAccessibleDescription(
    "End date must be on or after the start date.",
  );
  expect(end).toBeInvalid();
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.queryByText("No records match these filters.")).toBeNull();
  set(end, "2026-12-10");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("cell", { name: "42.5" })).toBeVisible();
  set(start, "");
  set(end, "2026-12-09");
  expect(screen.getByText("No records match these filters.")).toBeVisible();
  set(end, "");
  expect(screen.getByRole("cell", { name: "42.5" })).toBeVisible();
});

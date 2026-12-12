import { expect, it } from "vitest";
import { frame, project, travel } from "@/lib/globe";

it.each([
  [390, 430],
  [1440, 900],
  [820, 680],
])("centers the selected city at %i x %i", (width, height) => {
  for (const latitude of [-89, -30, 0, 30, 89]) {
    for (const zoom of [0.42, 1, 3.5]) {
      const view = { latitude, longitude: 179, zoom };
      const p = project(view, frame(view, width, height));
      expect(p?.x).toBeCloseTo(width * (width < 820 ? 0.49 : 0.6));
      expect(p?.y).toBeCloseTo(height * (width < 820 ? 0.43 : 0.46));
    }
  }
});

it("hides markers beyond the horizon and wraps across the date line", () => {
  const camera = frame({ latitude: 0, longitude: 179, zoom: 1 }, 1200, 800);
  expect(project({ latitude: 0, longitude: -1 }, camera)).toBeNull();
  expect(project({ latitude: 0, longitude: -179 }, camera)!.x).toBeGreaterThan(
    camera.x,
  );
});

it("takes the short route across the date line and lands exactly at the destination", () => {
  const a = { latitude: 30, longitude: 179, zoom: 1 };
  const b = { latitude: -30, longitude: -179, zoom: 1 };
  expect(travel(a, b, 0, true)).toEqual(a);
  expect(travel(a, b, 0.5, true)).toMatchObject({
    latitude: 0,
    longitude: 180,
  });
  expect(travel(a, b, 0.5, true).zoom).toBeLessThan(1);
  expect(travel(a, b, 1, true)).toEqual(b);
  expect(travel(b, a, 0.5, true).longitude).toBe(-180);
});

it("keeps zoom within bounds and moves monotonically without a flight", () => {
  const a = { latitude: 0, longitude: 0, zoom: 0.42 };
  const b = { latitude: 0, longitude: 180, zoom: 3.5 };
  expect(travel(a, { ...b, zoom: 0.42 }, 0.5, true).zoom).toBe(0.42);
  expect(travel(a, b, 0.1).zoom).toBeLessThan(travel(a, b, 0.7).zoom);
  expect(travel(a, b, 0.7).zoom).toBeLessThan(b.zoom);
});

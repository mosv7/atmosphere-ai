import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs/promises';

async function capture(page: import('@playwright/test').Page, name: string) {
  if (!process.env.SCREENSHOT_DIR) return;
  await expect(page.locator('.skeleton')).toHaveCount(0);
  if (await page.locator('.map-canvas').count()) {
    await expect(page.locator('.globe-pin.selected')).toBeVisible();
    await expect(page.locator('.night-canvas')).toHaveAttribute('data-moving', 'false');
  }
  await fs.mkdir(process.env.SCREENSHOT_DIR, { recursive: true });
  // Canvas animations run outside Playwright's CSS animation controls.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  try {
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, name), fullPage: true, animations: 'disabled' });
  } finally {
    await page.emulateMedia({ reducedMotion: null });
  }
}

test('real overview connects to a persisted 72-hour model forecast', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await request.get('/api/forecast/72h?city_id=cairo');
  expect(response.ok()).toBeTruthy();
  const forecast = await response.json();
  expect(forecast.values).toHaveLength(72);
  const issue = Date.parse(forecast.issued_at);
  forecast.values.forEach((row: { timestamp: string; horizon_hours: number }, index: number) => {
    expect(row.horizon_hours).toBe(index + 1);
    expect(Date.parse(row.timestamp)).toBeGreaterThan(issue);
    if (index) expect(Date.parse(row.timestamp) - Date.parse(forecast.values[index - 1].timestamp)).toBe(3_600_000);
  });
  await page.goto('/');
  await expect(page).toHaveTitle(/Atmosphere AI/i);
  await expect(page.getByRole('heading', { name: 'Cairo, Egypt' })).toBeVisible();
  await expect(page.locator('.big-number')).toHaveText(/[0-9]/);
  await expect(page.locator('.night-canvas')).toBeVisible();
  await expect(page.locator('.globe-inspector')).toHaveCSS('backdrop-filter', /blur/);
  await expect.poll(async () => (await page.locator('.map-canvas').boundingBox())?.height || 0).toBeGreaterThan(300);
  await expect(page.locator('.globe-pin.selected')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();
  await page.locator('.forecast-strip summary').click();
  await expect(page.getByText(forecast.model_version).first()).toBeVisible();
  await page.locator('.forecast-strip summary').click();
  await capture(page, 'overview-dark.png');
  await page.getByRole('link', { name: 'Forecast', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cairo · forecast' })).toBeVisible();
  const generatedResponse = page.waitForResponse(response => response.url().endsWith('/api/forecast/generate') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Refresh forecast', exact: true }).click();
  const generated = await generatedResponse;
  expect(generated.ok()).toBeTruthy();
  const generatedForecast = await generated.json();
  expect(generatedForecast.city.id).toBe('cairo');
  expect(generatedForecast.values).toHaveLength(72);
  expect(Date.parse(generatedForecast.issued_at)).toBeGreaterThanOrEqual(issue);
  await expect(page.getByRole('button', { name: 'Refresh forecast', exact: true })).toBeEnabled();
  await expect(page.getByText('1–7 of 72 hours', { exact: true })).toBeVisible();
  const viewport = page.getByRole('region', { name: 'Hourly predictions' });
  const visibleRows = () => viewport.evaluate(el => {
    const bottom = el.getBoundingClientRect().bottom;
    const top = el.querySelector('thead th')!.getBoundingClientRect().bottom;
    return [...el.querySelectorAll('tbody tr')].filter(row => {
      const rect = row.getBoundingClientRect();
      return rect.top >= top-1 && rect.bottom <= bottom+1;
    }).map(row => row.children[1].textContent);
  });
  expect(await visibleRows()).toEqual(['+1h','+2h','+3h','+4h','+5h','+6h','+7h']);
  await page.getByRole('button', { name: 'Next hours', exact: true }).click();
  await expect(page.getByText('8–14 of 72 hours', { exact: true })).toBeVisible();
  const hours = page.getByRole('region', { name: 'Hourly predictions' });
  await expect.poll(() => hours.evaluate(el => Math.round(el.scrollTop / el.querySelector('tbody tr')!.getBoundingClientRect().height))).toBe(7);
  await expect.poll(visibleRows).toEqual(['+8h','+9h','+10h','+11h','+12h','+13h','+14h']);
  await page.getByRole('button', { name: 'Previous hours' }).click();
  await expect(page.getByText('1–7 of 72 hours')).toBeVisible();
  await page.getByLabel('Forecast horizon', { exact: true }).selectOption('24');
  await expect(page.getByText('1–7 of 24 hours', { exact: true })).toBeVisible();
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByText('no calibrated uncertainty estimate', { exact: false })).toBeHidden();
  await page.getByText('Forecast notes').click();
  await expect(page.getByText('no calibrated uncertainty estimate', { exact: false })).toBeVisible();
  await capture(page, 'forecast-studio.png');
  expect(errors).toEqual([]);
});

test('worldwide search selects London and persists the city across routes', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('combobox', { name: 'Search worldwide cities' });
  await search.fill('London');
  const result = page.getByRole('listbox', { name: 'City results' }).getByRole('option').filter({ hasText: 'United Kingdom' }).first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page.getByRole('heading', { name: /^London,/ })).toBeVisible();
  await page.getByRole('link', { name: 'Cities', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^London, United Kingdom/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /^London, United Kingdom/ })).toBeVisible();
});

test('all analysis screens render real model and dataset metadata', async ({ page }) => {
  await page.goto('/models');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'LightGBM', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'XGBoost', exact: true })).toBeVisible();
  await expect(page.getByText('Training provenance')).toHaveCount(0);
  await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(5);
  for (const route of ['/city', '/explorer', '/data', '/status']) {
    await page.goto(route);
    if (route !== '/city') await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Application error:');
  }

  await page.goto('/comparison');
  await expect(page.getByPlaceholder('Add a second city')).toBeVisible();
  const positions = await page.locator('.comparison-search .city-search, .comparison-search select').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
  expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(3);
  const search = page.getByRole('combobox', { name: 'Search worldwide cities' }).last();
  await search.fill('London');
  await page.getByRole('listbox', { name: 'City results' }).getByRole('option').filter({ hasText: 'United Kingdom' }).first().click();
  await expect(page.getByRole('cell', { name: 'London', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Cairo', exact: true })).toBeVisible();
});

test('theme persistence and mobile navigation remain usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await capture(page, 'overview-light.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(5);
  await page.getByRole('link', { name: 'Cities', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cairo, Egypt' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();
  await capture(page, 'city-mobile.png');
});

test('source failure is actionable and recovers on retry', async ({ page }) => {
  const pattern = '**/api/air-quality/current?*';
  await page.route(pattern, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'QA: source temporarily unavailable' }) }));
  await page.goto('/');
  await expect(page.getByText('QA: source temporarily unavailable', { exact: false }).first()).toBeVisible();
  await page.unroute(pattern);
  await page.getByRole('button', { name: 'Try again', exact: true }).first().click();
  await expect(page.locator('.big-number')).toHaveText(/[0-9]/);
  await expect(page.getByRole('heading', { name: 'Cairo, Egypt' })).toBeVisible();
});

test('map zoom and location selection expose honest unsupported-model coverage', async ({ page }) => {
  await page.goto('/');
  const london = page.getByRole('button', { name: /^Select London/ }).first();
  await expect(london).toBeVisible();
  await expect(page.locator('.night-canvas')).toHaveAttribute('data-moving', 'false');
  const before = await london.getAttribute('style');
  const zoomOut = page.getByRole('button', { name: 'Zoom out', exact: true });
  await zoomOut.click();
  await expect.poll(() => london.getAttribute('style')).not.toBe(before);
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(london).toHaveAttribute('style', before!);
  for(let step=0; step<4; step++) await zoomOut.click();
  await page.getByRole('button', { name: /^Select Nairobi/ }).click();
  await expect(page.getByRole('heading', { name: /^Nairobi,/ })).toBeVisible();
  await expect(page.locator('.big-number')).toHaveText(/[0-9]/);
  await expect(page.getByText('Forecast coverage is limited to evaluated training cities.', { exact: false })).toBeVisible();
});

test('historical map controls retrieve actual records before the requested cutoff', async ({ page }) => {
  await page.goto('/');
  const snapshotResponse = page.waitForResponse(response => response.url().includes('/api/analytics/map-snapshot?') && response.url().includes('hours_ago=24'));
  await page.getByRole('button', { name: '24 hours ago' }).click();
  const response = await snapshotResponse;
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  const cutoff = Date.parse(data.target_timestamp);
  expect(data.cities.length).toBeGreaterThan(0);
  const cairo = data.cities.find((row: { city: { id: string } }) => row.city.id === 'cairo');
  expect(cairo.observation.pm25).not.toBeNull();
  for (const row of data.cities) {
    if (row.observation) expect(Date.parse(row.observation.timestamp)).toBeLessThanOrEqual(cutoff);
  }
  await expect(page.getByText('Archived CAMS estimate')).toBeVisible();
  await expect(page.getByText('Stored estimate at or before', {exact:false})).toBeVisible();
});

test('globe switches time and pollutant using the selected city archive', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.forecast-strip canvas')).toBeVisible();
  await page.getByLabel('Map pollutant').selectOption('no2');
  const response = page.waitForResponse(res => res.url().includes('map-snapshot?city_ids=cairo&hours_ago=24'));
  await page.getByRole('button', { name: '24 hours ago' }).click();
  const { cities } = await (await response).json();
  await expect(page.locator('.big-number')).toHaveText(cities[0].observation.no2.toLocaleString('en', { maximumFractionDigits: 1 }));
  await expect(page.locator('.forecast-strip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Latest' }).click();
  await expect(page.locator('.forecast-strip canvas')).toBeVisible();
  await expect(page.getByLabel('Map pollutant')).toHaveValue('no2');
  await page.locator('.night-canvas').press('ArrowRight');
  await page.getByRole('button', { name: 'Recenter on selected city' }).click();
  await expect(page.locator('.globe-pin.selected')).toBeVisible();
});

test('no WebGL still permits selecting a city and viewing its readings', async ({page}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        return kind === 'webgl2' ? null : Reflect.apply(original, this, [kind,...args]);
      }
    });
  });
  await page.goto('/');
  await expect(page.getByText('3D view unavailable')).toBeVisible();
  await page.getByLabel('Choose a monitoring city').selectOption('london');
  await expect(page.getByRole('heading', { name: /^London,/ })).toBeVisible();
  await expect(page.locator('.big-number')).toHaveText(/[0-9]/);
});

test('reduced motion keeps globe controls and theme changes immediate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.globe-pin.selected')).toBeVisible();
  await page.getByRole('button', { name: '24 hours ago' }).click();
  await expect(page.getByRole('button', { name: '24 hours ago' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.globe-inspector')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.globe-times .sliding-highlight')).toBeHidden();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('selection follows the active tab across screen sizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/city');
  await page.getByRole('button', { name: '30d', exact: true }).click();
  const alignment = (selector: string) => page.locator(selector).evaluate(el => {
    const pill = el.querySelector('.sliding-highlight')!.getBoundingClientRect();
    const active = el.querySelector('[aria-current], [aria-pressed="true"]')!.getBoundingClientRect();
    return Math.max(Math.abs(pill.left - active.left), Math.abs(pill.right - active.right), Math.abs(pill.top - active.top));
  });
  await expect.poll(() => alignment('.segmented')).toBeLessThan(1.1);
  await expect.poll(() => alignment('.primary-links')).toBeLessThan(1.1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'Forecast', exact: true }).click();
  await expect(page).toHaveURL(/\/forecast$/);
  await expect.poll(() => alignment('.primary-links')).toBeLessThan(1.1);
});

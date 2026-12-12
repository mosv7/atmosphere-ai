# Atmosphere AI interface

## Appearance

The five tabs are Globe, Cities, Forecast, Compare and Models. At 1000px and below, navigation moves to a floating bottom bar. The previous explorer, data and status URLs redirect to the globe.

| Role | Dark | Light |
|---|---|---|
| Canvas | #0D0D12 | #F2F2F7 |
| Panel | #1B1B24 | #FFFFFF |
| Text | #FAFAFF | #181820 |
| Secondary text | #B8B9C8 | #595B70 |
| Selection | #89BCFF | #075DCB |
| Prediction | #C6A4FF | #7043B9 |

The system font on Apple platforms and locally bundled DM Sans elsewhere keep labels compact. Shared controls and panels live in `frontend/app/globals.css`. The globe uses translucent surfaces with subtle highlights and a separate high-contrast fallback in `frontend/app/globe.css`.

## Night globe

The WebGL 2 renderer and city markers share a projection in `frontend/lib/globe.ts`. Drag or use arrow keys to rotate, use plus and minus to zoom, and press Home to recenter. Without WebGL the user can choose a city over a static map.

The two WebP textures in `frontend/public` are scaled from [NASA Earth Observatory’s 2016 Black Marble global map](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) at 3 km resolution. The renderer adjusts the colors and draws the atmospheric rim. Night lights are a fixed geographic reference. Only API responses supply air quality values.

The globe shows either the latest estimate and available PM2.5 forecast or an archived reading at or before the chosen cutoff. Stored values may have been revised. Actual source timestamps use the selected city's timezone.

## Interaction

- Providers persist city and theme. CitySearch debounces queries for 300 ms and supports keyboard selection, cancellation and retry.
- Cities pairs concentration history with current readings. The weather row and hourly and daily charts flow into a summary of coverage and outliers.
- Forecast shows seven hours at a time. Sticky headings, arrow controls and native scrolling expose the remaining rows. Reduced motion disables smooth scrolling. Expand Forecast notes for model limits.
- Compare places city search, pollutant, period and selected cities together. The conditions table appears once two cities are selected.
- Models shows validation and test metrics, diagnostics and city-level scores. Feature importance belongs to the selected version.

## Motion

The globe pans along the shorter longitude arc when switching cities. Dragging cancels a flight, flicking coasts briefly, and a two-finger pinch changes the zoom. Select the active pin or press Home on the globe to recenter.

The selected tab and time controls slide into place. A circular theme transition starts at the toggle in browsers that support view transitions. The number highlight always displays the actual value. Reduced motion skips automatic camera movement, chart animation, highlights and transitions while preserving direct input.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` from `frontend`. With the app, API and trained model running, use `npm run test:e2e`. Set `E2E_BROWSER_CHANNEL=chrome` for Chrome.

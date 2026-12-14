# Atmosphere AI user guide and final demo

Open the [live Railway dashboard](https://atmosphere-web-production-0d640aae.up.railway.app/). To run it locally, follow the [setup instructions](../README.md#run) and open [the local dashboard](http://127.0.0.1:3000).

## A five-minute demonstration

| Time | Action | What the audience should see |
| --- | --- | --- |
| 0:00–0:45 | In **Globe**, select Cairo on the globe or search for Cairo, Egypt. | The city card shows the latest available estimate. Read its timestamp and PM2.5 concentration in µg/m³. Explain that CAMS estimates come from an atmospheric model. |
| 0:45–1:30 | Open **Cities**. Inspect the recent PM2.5 trend. | Identify a time when the estimate rose or fell. A missing value means the source supplied no usable value for that hour. |
| 1:30–2:45 | Open **Forecast**, select 72 hours, then choose **Refresh forecast**. Switch to 24 hours. | The solid line shows source history and the dashed line shows the project's prediction. Read the expected peak and local time. The average and peak apply to the selected horizon. The hourly table and model version let the audience inspect the result. |
| 2:45–3:45 | Open **Models** and compare LightGBM with the two baselines. | MAE is the average absolute difference from the CAMS target, in µg/m³. Lower is better. Validation selected the model. The later test period estimates performance on unseen dates. |
| 3:45–4:30 | Open **Compare** and add London, United Kingdom as a second city. | The table identifies each city and its estimates. Check timestamps before comparing concentrations. |
| 4:30–5:00 | Return to **Globe** and select Nairobi. | Current and historical estimates remain available when the source responds. The forecast panel explains the coverage restriction because Nairobi was reserved for evaluation. |

On mobile, use the bottom navigation bar to switch screens. In city search, type at least two characters, check country and region, and select a suggestion. The arrow keys and Enter also select a result. Comparison accepts two to five distinct cities.

## Screen gallery

These December 2026 examples come from different sessions. Check the time shown on each screen before comparing values. The Compare capture shows zero current estimates for both cities. Those values are unverified and should not be interpreted as clean air.

| Screen | Desktop | Mobile preview |
| --- | --- | --- |
| Globe | [Night view](screenshots/globe.png) · [Light theme](screenshots/globe-light.png) | [City selection](screenshots/globe-mobile.png) |
| Cities | [History, weather and coverage](screenshots/cities.png) | [Seven-day trend](screenshots/city-mobile.png) |
| Forecast | [72 hours](screenshots/forecast.png) · [24 hours](screenshots/forecast-24.png) | [Forecast chart](screenshots/forecast-mobile.png) |
| Compare | [Cairo and London](screenshots/compare.png) | [City selection](screenshots/compare-mobile.png) |
| Models | [Leaderboard and error charts](screenshots/models.png) | [Leaderboard](screenshots/models-mobile.png) |

## If a panel cannot show a result

| What you see | What to do |
| --- | --- |
| Empty search results | Check the spelling, try a shorter city name and choose from the returned locations. |
| Source request failed | Use the panel's retry control. Check the [API health endpoint](https://atmosphere-web-production-0d640aae.up.railway.app/api/health) for database connectivity. |
| No model or unsupported city | Select Cairo or another training city. If Cairo also has no active model, the operator can follow the collection and training steps in the deployment guide. |
| Old or missing forecast input | Check the input time under **Forecast** and look for gaps in **Cities**. Retry after current source data arrives. A stored historical example is available in the notebook. |

## Before presenting from a hosted address

1. Open the hosted frontend in a fresh browser session on another device. Visit `/api/health` on the same host and check for `status: ok` and `database: connected`.
2. Generate a Cairo forecast. Verify the issue time, model version and all 72 hourly rows across the table pages. Health alone only checks database readiness.
3. Repeat the city selection and navigation on a phone. If upstream data is unavailable, show the labeled historical notebook example and disclose the interruption to the audience.

[Arabic illustrated guide](../deliverables/app-screenshots/Atmosphere-AI-Screen-Guide-AR.pdf) · [Screen captures](../deliverables/app-screenshots/Atmosphere-AI-Screenshots-Only.pdf) · [Architecture](ARCHITECTURE.md) · [API reference](API.md) · [Deployment](DEPLOYMENT.md)

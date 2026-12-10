# Atmosphere AI user guide and final demo

Start the application using the [setup instructions](../README.md#run). For a local presentation open [the dashboard](http://127.0.0.1:3000). The evaluator needs the hosted frontend address to open the app from a different computer.

## A five-minute demonstration

| Time | Action | What the audience should see |
| --- | --- | --- |
| 0:00–0:45 | In **Overview**, select Cairo on the map or search for Cairo, Egypt. | The city card shows the latest available estimate. Read its timestamp and PM2.5 concentration in µg/m³. Explain that CAMS estimates come from an atmospheric model. |
| 0:45–1:30 | Open **City intelligence**. Inspect the recent PM2.5 trend. | Identify a time when the estimate rose or fell. A missing value means the source supplied no usable value for that hour. |
| 1:30–2:45 | Open **Forecast studio**, select 72 hours, then choose **Refresh forecast**. Switch to 24 hours. | The solid line shows source history and the dashed line shows the project's prediction. Read the expected peak and local time. The average and peak apply to the selected horizon. The hourly table and model version let the audience inspect the result. |
| 2:45–3:45 | Open **Model intelligence** and compare LightGBM with the two baselines. | MAE is the average absolute difference from the CAMS target, in µg/m³. Lower is better. Validation selected the model. The later test period estimates performance on unseen dates. |
| 3:45–4:30 | Open **Comparison** and add London, United Kingdom as a second city. | The table identifies each city and its estimates. Check timestamps before comparing concentrations. |
| 4:30–5:00 | Return to **Overview** and select Nairobi. | Current and historical estimates remain available when the source responds. The forecast panel explains the coverage restriction because Nairobi was reserved for evaluation. |

On mobile, open the navigation menu to switch screens. In city search, type at least two characters, check country and region, and select a suggestion. The arrow keys and Enter also select a result. Comparison accepts two to five distinct cities.

## If a panel cannot show a result

| What you see | What to do |
| --- | --- |
| Empty search results | Check the spelling, try a shorter city name and choose from the returned locations. |
| Source request failed | Use the panel's retry control. Open **System status** to inspect source checks and recent ingestion. |
| No model or unsupported city | Select Cairo or another training city. If Cairo also has no active model, the operator can follow the collection and training steps in the deployment guide. |
| Old or missing forecast input | Inspect the input time and the city's coverage in **Data explorer**. Retry after current source data arrives. A stored historical example is available in the notebook. |

## Before presenting from a hosted address

1. Open the hosted frontend in a fresh browser session on another device. Visit `/api/health` on the same host and check for `status: ok` and `database: connected`.
2. Generate a Cairo forecast. Verify the issue time, model version and all 72 hourly rows across the table pages. Health alone only checks database readiness.
3. Repeat the city selection and navigation on a phone. If upstream data is unavailable, show the labeled historical notebook example and disclose the interruption to the audience.

[Arabic illustrated guide](../deliverables/app-screenshots/Atmosphere-AI-Screen-Guide-AR.pdf) · [Screen captures](../deliverables/app-screenshots/Atmosphere-AI-Screenshots-Only.pdf) · [Architecture](ARCHITECTURE.md) · [API reference](API.md) · [Deployment](DEPLOYMENT.md)

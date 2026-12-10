# Market readiness

## Who would use it and why?

The proposed first customer is a university instructor teaching environmental data science. Their class needs to answer a question a map alone cannot settle: how much confidence should students place in tomorrow's PM2.5 prediction for Cairo? Preparing that exercise normally requires matching timestamps, fitting baselines and assembling several charts.

Atmosphere AI provides the source trend, a versioned 72-hour forecast and a model comparison in one workflow. An instructor can demonstrate it live, then give students the executed notebook and the same eight-city dataset to investigate where forecast errors increase. The prototype already supports that exercise. Instructor demand, time saved and willingness to pay still need to be measured.

## What alternatives serve the same class?

| Option | What the instructor gets | When to choose it |
| --- | --- | --- |
| IQAir | A live air-quality map, city rankings and historical PM2.5 resources. [IQAir map and data tools](https://www.iqair.com/air-quality-map) | Choose it for a quick class discussion about current air quality and city rankings. |
| Open-Meteo Air Quality API | Programmable access to CAMS pollutant series and provider forecasts. It also supplies Atmosphere AI's air-quality inputs. [API documentation](https://open-meteo.com/en/docs/air-quality-api) | Choose it when building a custom forecast or data pipeline is the learning objective. |
| OpenAQ | Access to air-quality measurements by location and sensor. [OpenAQ API](https://docs.openaq.org/about/about) | Choose it for an exercise grounded in monitoring-station measurements. |
| Atmosphere AI | A ready-to-teach, city-level forecasting exercise with hourly predictions, baseline errors, reproducible inputs and an unseen-city test. [Assessment notebook](../deliverables/ml-evaluation/Atmosphere-AI-ML-Assessment-EN.ipynb) | Choose it when students need to inspect the evidence behind a trained model's predictions. |

There is no head-to-head accuracy study against these services. The demonstrated accuracy comparison uses persistence (repeat the latest value) and seasonal naive (repeat the daily pattern).

## How could a pilot sustain itself?

Start with one instructor, one class and one Cairo assignment. Ask students to identify the peak hour, explain MAE and show why Nairobi is outside supported forecast coverage. Record completion without assistance, preparation time versus the instructor's previous exercise, and the number of sessions interrupted by missing data. Ask the department whether it would fund a second class at the measured delivery cost.

The proposed paid offer is a hosted teaching workspace with a maintained dataset, setup support and a reproducible assignment. A department would pay per teaching term. The team would track hosting, database and artifact storage, provider access and instructor support hours during the pilot. The break-even fee per class is the total term cost divided by participating classes. Pricing, paying customers and retention are unvalidated. A commercial pilot needs appropriate Open-Meteo access in its budget. [Provider pricing and access](https://open-meteo.com/en/pricing)

## Where does the evidence stop?

- The source describes modeled outdoor concentrations at grid scale. Station or street-level accuracy requires separate validation.
- The deployed model configuration supports seven training cities. On the retrospective known-city test, LightGBM's mean absolute error was 8.58 µg/m³. In held-out Nairobi the seasonal baseline had lower MAE (3.85 versus 4.05 µg/m³). Searching a new city does not validate a forecast there.
- This prototype supplies PM2.5 point forecasts. Calibrated intervals, official AQI and medical alerts are outside its current scope. Archive revisions and upstream outages limit what a retrospective test can establish about live service. [Evaluation](ML_EVALUATION.json) · [Scientific and operational limits](LIMITATIONS.md)

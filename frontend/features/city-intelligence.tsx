"use client";
import {
  CloudRain,
  Compass,
  Droplets,
  Gauge,
  Thermometer,
  Wind,
} from "lucide-react";
import { SlidingHighlight } from "@/components/motion";
import { useState } from "react";
import {
  CityInspector,
  HistoryPanel,
  PageTitle,
  Panel,
  useCurrent,
  useHistory,
} from "@/components/environment-panels";
import { useEnvironment } from "@/components/providers";
import { formatValue, localTime, pollutants, type Pollutant } from "@/lib/api";
import { DataChart } from "@/components/data-chart";
import { QueryState } from "@/components/query-state";
export function CityIntelligence() {
  const { city } = useEnvironment();
  const [days, setDays] = useState(7);
  const [pollutant, setPollutant] = useState<Pollutant>("pm25");
  const current = useCurrent();
  const history = useHistory(days);
  const values = (history.data?.records ?? []).filter(
    (r) => r[pollutant] != null,
  );
  const mean = values.length
    ? values.reduce((sum, r) => sum + r[pollutant]!, 0) / values.length
    : null;
  const sd =
    mean != null
      ? Math.sqrt(
          values.reduce((sum, r) => sum + (r[pollutant]! - mean) ** 2, 0) /
            values.length,
        )
      : null;
  const anomalies =
    mean != null && sd != null
      ? values.filter((r) => Math.abs(r[pollutant]! - mean) > 3 * sd)
      : [];
  const hourly = new Map<number, number[]>();
  for (const row of values) {
    const hour = Number(
      new Intl.DateTimeFormat("en", {
        timeZone: city.timezone,
        hour: "2-digit",
        hourCycle: "h23",
      }).format(new Date(row.timestamp)),
    );
    hourly.set(hour, [...(hourly.get(hour) ?? []), row[pollutant]!]);
  }
  const daily = new Map<
    string,
    { timestamp: string; sum: number; count: number }
  >();
  for (const row of values) {
    const day = new Intl.DateTimeFormat("en-CA", {
      timeZone: city.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(row.timestamp));
    const previous = daily.get(day);
    daily.set(day, {
      timestamp: previous?.timestamp ?? row.timestamp,
      sum: (previous?.sum ?? 0) + row[pollutant]!,
      count: (previous?.count ?? 0) + 1,
    });
  }
  return (
    <>
      <PageTitle title={`${city.name}, ${city.country}`}>
        <select
          aria-label="History pollutant"
          value={pollutant}
          onChange={(e) => setPollutant(e.target.value as Pollutant)}
        >
          {pollutants.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
        <div className="segmented" aria-label="History range">
          <SlidingHighlight value={days} />
          {[1, 7, 30, 90].map((d) => (
            <button
              key={d}
              aria-pressed={days === d}
              onClick={() => setDays(d)}
            >
              {d === 1 ? "24h" : `${d}d`}
            </button>
          ))}
        </div>
      </PageTitle>
      <div className="detail-grid city-top">
        <HistoryPanel days={days} pollutant={pollutant} />
        <CityInspector pollutant={pollutant} />
      </div>
      <Panel
        title="Weather"
        action={
          current.data?.weather && (
            <span className="muted">
              {localTime(
                typeof current.data.weather.timestamp === "string"
                  ? current.data.weather.timestamp
                  : undefined,
                city.timezone,
                true,
              )}
            </span>
          )
        }
      >
        {current.isPending || current.error ? (
          <QueryState
            loading={current.isPending}
            error={current.error}
            retry={() => current.refetch()}
          />
        ) : current.data?.weather ? (
          <div className="weather-list" key={city.id}>
            {(
              [
                ["temperature", "Temperature", "°C", Thermometer],
                ["humidity", "Humidity", "%", Droplets],
                ["wind_speed", "Wind", "m/s", Wind],
                ["wind_direction", "Direction", "°", Compass],
                ["pressure", "Pressure", "hPa", Gauge],
                ["precipitation", "Rain", "mm", CloudRain],
              ] as const
            ).map(([key, label, unit, Icon]) => (
              <div key={key} className="weather-item">
                <small>
                  <Icon size={16} /> {label}
                </small>
                <strong>
                  {formatValue(current.data?.weather?.[key])}{" "}
                  <span>{unit}</span>
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-inline">
            Weather data is unavailable for this source time.
          </div>
        )}
      </Panel>

      <div className="split-grid">
        <Panel title="Hourly average">
          {values.length ? (
            <DataChart
              hourly
              height={224}
              series={[
                {
                  name: "Mean",
                  data: Array.from({ length: 24 }, (_, hour) => {
                    const group = hourly.get(hour);
                    return [
                      String(hour).padStart(2, "0") + ":00",
                      group
                        ? group.reduce((a, b) => a + b, 0) / group.length
                        : null,
                    ];
                  }),
                },
              ]}
            />
          ) : (
            <QueryState
              loading={history.isPending}
              error={history.error}
              empty
            />
          )}
        </Panel>
        <Panel title="Daily average">
          {daily.size ? (
            <DataChart
              height={224}
              series={[
                {
                  name: "Mean",
                  data: Array.from(daily.values()).map((d) => [
                    d.timestamp,
                    d.sum / d.count,
                  ]),
                },
              ]}
            />
          ) : (
            <QueryState
              loading={history.isPending}
              error={history.error}
              empty
            />
          )}
        </Panel>
      </div>
      {history.data && (
        <section className="panel city-summary">
          <div className="metric">
            <small>Coverage</small>
            <strong>
              {values.length} / {history.data.records.length}
            </strong>
          </div>
          <div className="metric">
            <small>Average</small>
            <strong>
              {formatValue(mean)} <small>µg/m³</small>
            </strong>
          </div>
          <div className="metric">
            <small>Source</small>
            <strong>{history.data.source}</strong>
          </div>
          <div className="metric">
            <small>Outliers (±3σ)</small>
            <strong>{values.length ? anomalies.length : "—"}</strong>
          </div>
          {anomalies.length > 0 && (
            <details>
              <summary>Recent outliers</summary>
              {anomalies
                .slice(-10)
                .reverse()
                .map((row) => (
                  <div className="metadata-row" key={row.timestamp}>
                    <span>{localTime(row.timestamp, city.timezone, true)}</span>
                    <span>{formatValue(row[pollutant])} µg/m³</span>
                  </div>
                ))}
            </details>
          )}
        </section>
      )}
    </>
  );
}

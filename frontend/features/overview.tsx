"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";
import { reducedMotion, SlidingHighlight } from "@/components/motion";
import { NightGlobe } from "@/components/night-globe";
import { useEnvironment } from "@/components/providers";
import {
  HistoryPanel,
  useCurrent,
  useForecast,
} from "@/components/environment-panels";
import { DataChart } from "@/components/data-chart";
import { Notice, QueryState } from "@/components/query-state";
import {
  api,
  formatValue,
  localTime,
  pollutants,
  type Pollutant,
} from "@/lib/api";
import { mapRequest, type MapSnapshot } from "@/lib/map-data";

const times = [
  [168, "7 days ago"],
  [24, "24 hours ago"],
  [0, "Latest"],
] as const;

function ForecastStrip() {
  const { city } = useEnvironment();
  const forecast = useForecast();
  const data = forecast.data;
  return (
    <section className="forecast-strip">
      <Link href="/forecast">
        PM2.5 · 72h <ArrowUpRight size={18} />
      </Link>
      {!data?.values.length || forecast.error ? (
        <QueryState
          loading={forecast.isPending}
          error={forecast.error}
          empty
          label="Forecast available after model training"
          retry={() => forecast.refetch()}
        />
      ) : (
        <>
          <DataChart
            compact
            height={138}
            series={[
              {
                name: "PM2.5 forecast",
                data: data.values.map((v) => [v.timestamp, v.predicted_pm25]),
              },
            ]}
          />
          <details>
            <summary>
              {data.model_family} ·{" "}
              {localTime(data.issued_at, city.timezone, true)}
            </summary>
            <span>{data.model_version}</span>
            {data.warnings?.map((w) => (
              <Notice key={w}>{w}</Notice>
            ))}
          </details>
        </>
      )}
    </section>
  );
}

function reflectLight(event: React.PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse" || reducedMotion()) return;
  const panel = event.currentTarget;
  const bounds = panel.getBoundingClientRect();
  panel.style.setProperty("--light-x", event.clientX - bounds.left + "px");
  panel.style.setProperty(
    "--light-y",
    event.clientY - bounds.top + panel.scrollTop + "px",
  );
}

function Readings({
  hoursAgo,
  pollutant,
  onChange,
}: {
  hoursAgo: number;
  pollutant: Pollutant;
  onChange: (p: Pollutant) => void;
}) {
  const { city } = useEnvironment();
  const current = useCurrent(hoursAgo === 0);
  const history = useQuery({
    queryKey: ["globe-history", city.id, hoursAgo],
    queryFn: ({ signal }) =>
      api<MapSnapshot>(mapRequest(city, [], hoursAgo), signal),
    enabled: hoursAgo > 0,
  });
  const archived = history.data?.cities.find((c) => c.city.id === city.id);
  const record = hoursAgo ? archived : current.data;
  const reading = record?.observation;
  const query = hoursAgo ? history : current;
  return (
    <div className="globe-inspector" onPointerMove={reflectLight}>
      <div className="globe-heading">
        <MapPin size={22} aria-hidden />
        <h1 key={city.id}>
          {city.name}, {city.country}
        </h1>
        <Link href="/city" aria-label={`View ${city.name} details`}>
          <ArrowUpRight size={21} />
        </Link>
      </div>
      <div className="globe-reading" aria-live="polite">
        <div>
          <select
            value={pollutant}
            aria-label="Map pollutant"
            onChange={(e) => onChange(e.target.value as Pollutant)}
          >
            {pollutants.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
          <p>{hoursAgo ? "Archived CAMS estimate" : "CAMS estimate"}</p>
        </div>
        <div className="globe-value">
          <strong
            className="big-number"
            key={`${city.id}-${pollutant}-${hoursAgo}-${reading?.[pollutant]}`}
          >
            {query.isPending ? "…" : formatValue(reading?.[pollutant])}
          </strong>
          <span>µg/m³</span>
        </div>
      </div>
      {reading && (
        <div className="source-date">
          <Clock3 size={14} />{" "}
          {localTime(reading.timestamp, city.timezone, true)} · {city.timezone}
        </div>
      )}
      {(query.error || query.isPending) && (
        <QueryState
          loading={query.isPending}
          error={query.error}
          retry={() => query.refetch()}
        />
      )}
      {hoursAgo > 0 && !query.isPending && !query.error && (
        <Notice>
          {reading
            ? "Stored estimate"
            : (archived?.error ?? "No stored estimate")}{" "}
          at or before{" "}
          {localTime(history.data?.target_timestamp, city.timezone, true)}.
        </Notice>
      )}
      {!!record?.warnings?.length && (
        <details>
          <summary>Source notes</summary>
          {record.warnings.map((w) => (
            <Notice key={w}>{w}</Notice>
          ))}
        </details>
      )}
      {!hoursAgo && <ForecastStrip />}
      {reading && (
        <dl className="globe-list" key={`${city.id}-${hoursAgo}`}>
          {pollutants
            .filter((p) => p.key !== pollutant)
            .map((p) => (
              <div key={p.key}>
                <dt>{p.label}</dt>
                <dd>
                  <strong>{formatValue(reading[p.key])}</strong>{" "}
                  <span>µg/m³</span>
                </dd>
              </div>
            ))}
        </dl>
      )}
      {hoursAgo > 0 && (
        <Link className="globe-detail" href="/city">
          City details <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}
export function Overview() {
  const [hoursAgo, setHoursAgo] = useState(0);
  const [pollutant, setPollutant] = useState<Pollutant>("pm25");
  return (
    <>
      <div className="globe-stage">
        <div className="globe-scene">
          <NightGlobe />
          <div role="group" aria-label="Reading time" className="globe-times">
            <SlidingHighlight value={hoursAgo} />
            {times.map(([hours, label]) => (
              <button
                key={hours}
                aria-pressed={hoursAgo === hours}
                onClick={() => setHoursAgo(hours)}
              >
                {label}
              </button>
            ))}
          </div>
          <a
            className="earth-credit"
            href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/"
            target="_blank"
            rel="noreferrer"
          >
            Night lights · NASA 2016
          </a>
        </div>
        <Readings
          hoursAgo={hoursAgo}
          pollutant={pollutant}
          onChange={setPollutant}
        />
      </div>
      <div className="globe-history">
        <HistoryPanel days={7} pollutant={pollutant} />
      </div>
    </>
  );
}

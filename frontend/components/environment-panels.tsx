"use client";

import { useQuery } from "@tanstack/react-query";
import { Clock3, Wind } from "lucide-react";
import {
  api,
  formatValue,
  localTime,
  pollutants,
  type Current,
  type Forecast,
  type History,
  type Pollutant,
} from "@/lib/api";
import { useEnvironment } from "./providers";
import { QueryState, Notice } from "./query-state";
import { DataChart } from "./data-chart";
export function useCurrent(enabled = true) {
  const { city } = useEnvironment();
  return useQuery({
    enabled,
    queryKey: ["current", city.id],
    queryFn: ({ signal }) =>
      api<Current>(
        `air-quality/current?city_id=${encodeURIComponent(city.id)}`,
        signal,
      ),
  });
}
export function useHistory(days = 7) {
  const { city } = useEnvironment();
  return useQuery({
    queryKey: ["history", city.id, days],
    queryFn: ({ signal }) =>
      api<History>(
        `air-quality/history?city_id=${encodeURIComponent(city.id)}&days=${days}`,
        signal,
      ),
  });
}
export function useForecast() {
  const { city } = useEnvironment();
  return useQuery({
    queryKey: ["forecast", city.id],
    queryFn: ({ signal }) =>
      api<Forecast>(
        `forecast/72h?city_id=${encodeURIComponent(city.id)}`,
        signal,
      ),
    retry: false,
  });
}
export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="page-controls">{children}</div>}
    </div>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function CityInspector({
  pollutant = "pm25",
}: {
  pollutant?: Pollutant;
}) {
  const { city } = useEnvironment();
  const query = useCurrent();
  const data = query.data;
  return (
    <section className="panel city-inspector">
      <div className="panel-heading">
        <h2>Current</h2>
        <span className="muted">µg/m³</span>
      </div>
      {query.isPending || query.error ? (
        <QueryState
          loading={query.isPending}
          error={query.error}
          retry={() => query.refetch()}
        />
      ) : (
        <>
          <dl className="current-readings" key={city.id}>
            {pollutants.map(({ key, label }) => (
              <div
                key={key}
                className={key === pollutant ? "highlight" : undefined}
              >
                <dt>{label}</dt>
                <dd>{formatValue(data?.observation?.[key])}</dd>
              </div>
            ))}
          </dl>
          <div className="source-date">
            <Clock3 size={14} />
            {localTime(data?.observation?.timestamp, city.timezone, true)} ·
            CAMS
          </div>
          {data?.warnings?.map((warning) => (
            <Notice key={warning}>{warning}</Notice>
          ))}
        </>
      )}
    </section>
  );
}
export function HistoryPanel({
  days = 7,
  pollutant = "pm25",
}: {
  days?: number;
  pollutant?: Pollutant;
}) {
  const query = useHistory(days);
  return (
    <Panel
      title={`${pollutants.find((p) => p.key === pollutant)?.label} · ${days === 1 ? "24 hours" : days + " days"}`}
      action={<Wind size={19} className="muted" />}
    >
      {query.isPending || query.error || !query.data?.records.length ? (
        <QueryState
          loading={query.isPending}
          error={query.error}
          empty={!query.data?.records.length}
          retry={() => query.refetch()}
        />
      ) : (
        <DataChart
          series={[
            {
              name: "CAMS",
              data: query.data.records.map((row) => [
                row.timestamp,
                row[pollutant],
              ]),
            },
          ]}
        />
      )}
    </Panel>
  );
}

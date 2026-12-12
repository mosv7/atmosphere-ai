"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { ECharts, EChartsOption } from "echarts";
import { useReducedMotion } from "./motion";
import { useEnvironment } from "./providers";
import { localTime } from "@/lib/api";
import { chartPalette, chartColor } from "@/lib/chart-theme";
const EChart = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => <div className="chart-loading skeleton" />,
});
export type ChartSeries = {
  name: string;
  data: [string, number | null][];
  color?: string;
  dashed?: boolean;
};
export function DataChart({
  series,
  hourly = false,
  compact = false,
  height = 280,
  unit = "µg/m³",
  boundary,
}: {
  series: ChartSeries[];
  hourly?: boolean;
  compact?: boolean;
  height?: number;
  unit?: string;
  boundary?: string;
}) {
  const { theme, city } = useEnvironment();
  const reduced = useReducedMotion();
  const [chart, setChart] = useState<ECharts | null>(null);
  useEffect(() => {
    if (!chart || chart.isDisposed()) return;
    const observer = new ResizeObserver(([entry]) => {
      if (
        !chart.isDisposed() &&
        Math.abs(chart.getWidth() - entry.contentRect.width) > 1
      ) {
        chart.resize({ width: "auto", height: "auto" });
      }
    });
    observer.observe(chart.getDom());
    return () => observer.disconnect();
  }, [chart]);
  const muted = theme === "dark" ? "#b8b9c8" : "#526676";
  const border = theme === "dark" ? "#383842" : "#d9e2e8";
  const options: EChartsOption = {
    animation: !reduced,
    animationDuration: compact ? 580 : 760,
    animationEasing: "cubicOut",
    animationDurationUpdate: 320,
    animationEasingUpdate: "cubicOut",
    color: compact ? [chartPalette(theme)[0]] : chartPalette(theme),
    grid: compact
      ? { left: 34, right: 18, top: 12, bottom: 28 }
      : { left: 55, right: 25, top: 35, bottom: 50 },
    tooltip: {
      confine: true,
      transitionDuration: reduced ? 0 : 0.14,
      trigger: "axis",
      renderMode: "richText",
      backgroundColor: theme === "dark" ? "#1b1b24" : "#fff",
      borderColor: border,
      textStyle: { color: muted },
      valueFormatter: (value) =>
        `${typeof value === "number" ? value.toFixed(2) : value} ${unit}`,
      formatter: (params) => {
        const entries = (Array.isArray(params) ? params : [params]) as {
          value: unknown;
          seriesName?: string;
        }[];
        const timestamp = Array.isArray(entries[0]?.value)
          ? String(entries[0].value[0])
          : "";
        return (
          `${hourly ? timestamp : localTime(timestamp, city.timezone, true)} · ${city.timezone}\n` +
          entries
            .map((entry) => {
              const value = Array.isArray(entry.value) ? entry.value[1] : null;
              return `${entry.seriesName ?? "Concentration"}: ${typeof value === "number" ? value.toFixed(2) : "—"} ${unit}`;
            })
            .join("\n")
        );
      },
    },
    legend: {
      show: !compact && series.length > 1,
      top: 0,
      textStyle: { color: muted, fontSize: 11 },
      icon: "roundRect",
      itemWidth: 14,
      itemHeight: 3,
    },
    xAxis: hourly
      ? {
          type: "category",
          data: series[0].data.map(([hour]) => hour),
          axisTick: { show: false },
          axisLabel: { color: muted, hideOverlap: true, fontSize: 11 },
        }
      : compact
        ? {
            type: "category",
            boundaryGap: false,
            data: series[0].data.map(([time]) => time),
            axisTick: { show: false },
            axisLine: { lineStyle: { color: border } },
            axisLabel: {
              color: muted,
              fontSize: 11,
              interval: (index: number) => [0, 23, 47, 71].includes(index),
              formatter: (_: string, index: number) => `+${index + 1}h`,
            },
          }
        : {
            type: "time",
            splitNumber: 4,
            axisLine: { lineStyle: { color: border } },
            axisLabel: {
              color: muted,
              fontSize: 10,
              formatter: (value: number) =>
                localTime(new Date(value).toISOString(), city.timezone, true),
              hideOverlap: true,
            },
            splitLine: { show: false },
          },
    yAxis: {
      type: "value",
      name: compact ? "" : unit,
      nameTextStyle: { color: muted, fontSize: 10 },
      axisLabel: { color: muted, fontSize: 10 },
      splitLine: { lineStyle: { color: border, type: "dashed" } },
    },
    series: series.map((item, index) =>
      hourly
        ? {
            name: item.name,
            type: "bar",
            animationDelay: (index: number) => index * 15,
            data: item.data,
            itemStyle: { borderRadius: [5, 5, 0, 0] },
          }
        : {
            name: item.name,
            type: "line",
            data: item.data,
            showSymbol: item.data.length === 1,
            connectNulls: false,
            lineStyle: {
              width: 2,
              color: chartColor(item.color, theme),
              type: item.dashed ? "dashed" : "solid",
            },
            itemStyle: { color: chartColor(item.color, theme) },
            areaStyle:
              index === 0 ? { opacity: compact ? 0.17 : 0.055 } : undefined,
            ...(boundary && index === 0
              ? {
                  markLine: {
                    silent: true,
                    symbol: "none",
                    label: { show: false },
                    lineStyle: { color: muted, type: "dashed" },
                    data: [{ xAxis: boundary }],
                  },
                }
              : {}),
          },
    ),
    aria: { enabled: true, decal: { show: false } },
  };
  return (
    <div
      className="data-chart"
      role="img"
      aria-label={`Time series chart: ${series.map((s) => s.name).join(", ")} in ${unit}`}
    >
      <EChart
        option={options}
        onChartReady={setChart}
        autoResize={false}
        style={{ height, width: "100%" }}
        notMerge
        lazyUpdate
      />
    </div>
  );
}

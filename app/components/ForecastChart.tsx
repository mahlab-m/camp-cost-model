"use client";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { segmentTotals } from "../lib/recalc";
import { ForecastResult } from "../lib/types";

interface Props {
  actuals: Record<string, Record<string, number>>;
  forecast: ForecastResult;
  selectedNode: string | null;
}

const SEGMENT_COLORS: Record<string, string> = {
  Housing: "#60a5fa",
  Catering: "#34d399",
  "Camp Services": "#f87171",
};

function formatM(v: number | undefined) {
  if (v === undefined) return "";
  return `QAR ${(v / 1_000_000).toFixed(1)}M`;
}

export default function ForecastChart({ actuals, forecast, selectedNode }: Props) {
  const isRoot = !selectedNode || selectedNode === "Camp Cost";

  if (isRoot) {
    // Stacked segment view
    const totals = segmentTotals(actuals, forecast);
    const years = Array.from(
      new Set(
        Object.values(totals).flatMap((rows) => rows.map((r) => r.year))
      )
    ).sort();

    const data = years.map((yr) => {
      const row: Record<string, number | string> = { year: yr };
      for (const [seg, rows] of Object.entries(totals)) {
        const entry = rows.find((r) => r.year === yr);
        if (entry?.actual !== undefined) row[`${seg} actual`] = entry.actual;
        if (entry?.forecast !== undefined) row[`${seg} forecast`] = entry.forecast;
      }
      return row;
    });

    return (
      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="year" stroke="#9ca3af" tick={{ fontSize: 11 }} />
            <YAxis
              stroke="#9ca3af"
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`}
            />
            <Tooltip formatter={(v) => formatM(Number(v))} />
            <Legend />
            <ReferenceLine x={2025} stroke="#6b7280" strokeDasharray="4 4" label={{ value: "Forecast →", fill: "#9ca3af", fontSize: 10 }} />
            {Object.entries(SEGMENT_COLORS).flatMap(([seg, color]) => [
              <Line
                key={`${seg}-a`}
                dataKey={`${seg} actual`}
                name={`${seg}`}
                stroke={color}
                strokeWidth={2}
                dot={false}
              />,
              <Line
                key={`${seg}-f`}
                dataKey={`${seg} forecast`}
                stroke={color}
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={false}
                legendType="none"
              />,
            ])}
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Single node view
  const nodeActuals = actuals[selectedNode] ?? {};
  const nodeForecast = forecast[selectedNode] ?? {};

  const allYears = Array.from(
    new Set([...Object.keys(nodeActuals), ...Object.keys(nodeForecast)])
  )
    .map(Number)
    .sort();

  const data = allYears.map((yr) => ({
    year: yr,
    actual: nodeActuals[String(yr)],
    forecast: nodeForecast[String(yr)],
  }));

  const label = selectedNode.split(" > ").pop() ?? selectedNode;

  return (
    <div className="w-full h-72">
      <div className="text-xs text-gray-400 mb-2 truncate">{selectedNode}</div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="year" stroke="#9ca3af" tick={{ fontSize: 11 }} />
          <YAxis
            stroke="#9ca3af"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`}
          />
          <Tooltip formatter={(v) => formatM(Number(v))} />
          <Legend />
          <ReferenceLine x={2025} stroke="#6b7280" strokeDasharray="4 4" />
          <Line dataKey="actual" name={`${label} (actual)`} stroke="#60a5fa" strokeWidth={2} dot={{ r: 3 }} connectNulls />
          <Line dataKey="forecast" name={`${label} (forecast)`} stroke="#60a5fa" strokeWidth={2} strokeDasharray="5 3" dot={false} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

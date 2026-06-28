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
import { totalByYear } from "../lib/recalc";
import { ScenarioForecasts, Scenario } from "../lib/types";

interface Props {
  actuals: Record<string, Record<string, number>>;
  scenarios: ScenarioForecasts;
  activeScenarios: Set<Scenario>;
  selectedNode: string | null;
  monthsActuals: number;
  estimate2025?: Record<string, number>;
}

const SCENARIO_STYLE: Record<string, { color: string; dash?: string; label: string }> = {
  base:      { color: "#60a5fa", label: "Base forecast (2026–2030)" },
  optimised: { color: "#34d399", dash: "6 3", label: "Optimised" },
  stressed:  { color: "#f87171", dash: "6 3", label: "Stressed" },
};


function fmtM(v: unknown) {
  const n = Number(v);
  if (isNaN(n)) return "";
  return `QAR ${(n / 1_000_000).toFixed(1)}M`;
}

// Aggregate all nodes that are at or under a given path prefix (handles intermediate/parent nodes)
function aggregateByPrefix(
  prefix: string,
  data: Record<string, Record<string, number>>
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const [node, yearMap] of Object.entries(data)) {
    if (node === prefix || node.startsWith(prefix + " > ")) {
      for (const [yr, val] of Object.entries(yearMap)) {
        totals[yr] = (totals[yr] ?? 0) + val;
      }
    }
  }
  return totals;
}

export default function ForecastChart({
  actuals,
  scenarios,
  activeScenarios,
  selectedNode,
  monthsActuals,
  estimate2025,
}: Props) {
  const isRoot = !selectedNode || selectedNode === "Camp Cost";
  const isPartial = monthsActuals < 12;

  // ── Root view: total cost by year, scenario lines ─────────────────────────
  if (isRoot) {
    const activeScenarioObj: Partial<ScenarioForecasts> = {};
    Array.from(activeScenarios).forEach((sc) => {
      activeScenarioObj[sc] = scenarios[sc];
    });

    const data = totalByYear(actuals, activeScenarioObj, estimate2025);

    return (
      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="year"
              stroke="#9ca3af"
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => v === 2025 && isPartial ? "2026E" : String(v)}
            />
            <YAxis
              stroke="#9ca3af"
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`}
            />
            <Tooltip formatter={(v) => fmtM(v)} />
            <Legend />
            <ReferenceLine
              x={2025}
              stroke="#6b7280"
              strokeDasharray="4 4"
              label={{ value: "Forecast →", fill: "#9ca3af", fontSize: 10 }}
            />

            {/* Historical line */}
            <Line
              dataKey="actual"
              name={isPartial ? "Historical (+ 2026E)" : "Historical (2021–2025)"}
              stroke="#9ca3af"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />

            {/* Scenario forecast lines */}
            {Array.from(activeScenarios).flatMap((sc) => {
              const s = SCENARIO_STYLE[sc];
              return [
                <Line
                  key={sc}
                  dataKey={sc}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={sc === "base" ? undefined : s.dash}
                  dot={false}
                  connectNulls
                />,
              ];
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ── Single node view (aggregates child nodes for intermediate/parent selections) ───
  const nodeActuals = aggregateByPrefix(selectedNode, actuals);

  // Aggregate estimate2025 across all child nodes
  const nodeEstimate2025 = estimate2025
    ? Object.entries(estimate2025)
        .filter(([n]) => n === selectedNode || n.startsWith(selectedNode + " > "))
        .reduce((s, [, v]) => s + v, 0)
    : undefined;

  // Aggregate scenario forecasts for this prefix
  const nodeScenarios: Record<string, Record<string, number>> = {};
  Array.from(activeScenarios).forEach((sc) => {
    nodeScenarios[sc] = aggregateByPrefix(selectedNode, scenarios[sc]);
  });

  const allYears = Array.from(
    new Set([
      ...Object.keys(nodeActuals),
      ...Object.keys(nodeScenarios["base"] ?? {}),
    ])
  )
    .map(Number)
    .sort();

  const data = allYears.map((yr) => {
    const row: Record<string, number | string> = { year: yr };
    const isActualYear = yr <= 2025;
    if (isActualYear) {
      const val = yr === 2025 && nodeEstimate2025 !== undefined
        ? nodeEstimate2025
        : nodeActuals[String(yr)];
      if (val !== undefined) row["actual"] = val;
    } else {
      Array.from(activeScenarios).forEach((sc) => {
        const val = nodeScenarios[sc]?.[String(yr)];
        if (val !== undefined) row[sc] = val;
      });
    }
    return row;
  });

  const label = selectedNode.split(" > ").pop() ?? selectedNode;

  return (
    <div className="w-full h-72">
      <div className="text-xs text-gray-400 mb-2 truncate">{selectedNode}</div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="year"
            stroke="#9ca3af"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => v === 2025 && isPartial ? "2026E" : String(v)}
          />
          <YAxis
            stroke="#9ca3af"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`}
          />
          <Tooltip formatter={(v) => fmtM(v)} />
          <Legend />
          <ReferenceLine x={2025} stroke="#6b7280" strokeDasharray="4 4" />

          <Line
            dataKey="actual"
            name={`${label} (historical)`}
            stroke="#9ca3af"
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls
          />
          {Array.from(activeScenarios).map((sc) => {
            const s = SCENARIO_STYLE[sc];
            return (
              <Line
                key={sc}
                dataKey={sc}
                name={`${label} (${s.label})`}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={sc === "base" ? undefined : s.dash}
                dot={false}
                connectNulls
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

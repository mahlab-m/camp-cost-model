"use client";
import { useEffect, useState, useMemo } from "react";
import { AppData, loadData, attachForecast } from "./lib/data";
import {
  SliderState,
  DEFAULT_SLIDERS,
  TreeNode,
  Scenario,
  ScenarioForecasts,
} from "./lib/types";
import {
  computeForecast,
  computeAllScenarios,
  compute2025Estimate,
  totalByYear,
} from "./lib/recalc";
import CostTree from "./components/CostTree";
import ForecastChart from "./components/ForecastChart";
import SliderPanel from "./components/SliderPanel";
import CommentaryPanel from "./components/CommentaryPanel";
import BenchmarkTable from "./components/BenchmarkTable";
import ScenarioToggle from "./components/ScenarioToggle";
import ReadmeTab from "./components/ReadmeTab";

type Tab = "dashboard" | "readme";

export default function Home() {
  const [data, setData] = useState<AppData | null>(null);
  const [sliders, setSliders] = useState<SliderState>(DEFAULT_SLIDERS);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [activeScenarios, setActiveScenarios] = useState<Set<Scenario>>(
    new Set<Scenario>(["base"])
  );
  const [tab, setTab] = useState<Tab>("readme");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData()
      .then(setData)
      .catch((e) => setError(String(e)));
  }, []);

  // All three scenario forecasts
  const scenarios: ScenarioForecasts | null = useMemo(() => {
    if (!data) return null;
    return computeAllScenarios(
      data.actuals,
      data.drivers,
      data.forecastConfig,
      sliders
    );
  }, [data, sliders]);

  // Legacy base forecast for tree delta display
  const legacyForecast = useMemo(() => {
    if (!data) return {};
    return computeForecast(data.actuals, data.drivers, sliders, data.forecastConfig);
  }, [data, sliders]);

  // Partial-year 2025 estimate
  const estimate2025 = useMemo(() => {
    if (!data || !scenarios || sliders.monthsActuals >= 12) return undefined;
    return compute2025Estimate(
      data.actuals,
      scenarios.base,
      sliders.monthsActuals
    );
  }, [data, scenarios, sliders.monthsActuals]);

  const treeWithForecast: TreeNode | null = useMemo(() => {
    if (!data) return null;
    const flaggedPaths = new Set(data.commentary.map((c) => c.node));
    return attachForecast(data.tree, legacyForecast, flaggedPaths);
  }, [data, legacyForecast]);

  // Header KPIs — use base scenario
  const headerTotals = useMemo(() => {
    if (!data || !scenarios) return [];
    return totalByYear(data.actuals, { base: scenarios.base }, estimate2025);
  }, [data, scenarios, estimate2025]);

  const total2025 = headerTotals.find((r) => r.year === 2025)?.actual ?? 0;
  const total2030 = headerTotals.find((r) => r.year === 2030)?.base ?? 0;
  const prizeTotal = data
    ? data.commentary.reduce((s, c) => s + c.size_of_prize_qar, 0)
    : 0;

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-red-400">
        Error loading data: {error}
      </div>
    );
  }

  if (!data || !treeWithForecast || !scenarios) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-500">
        Loading…
      </div>
    );
  }

  const isPartial = sliders.monthsActuals < 12;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white">
              Camp Cost Driver-Based Budget
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Operations department · 2021–{isPartial ? "2025 estimate" : "2025 actuals"} vs 2026–2030 forecast · Housing · Catering · Camp Services
            </p>
          </div>
          <div className="flex items-center gap-8 text-sm">
            <div className="text-right">
              <div className="text-xs text-gray-500 mb-0.5 whitespace-nowrap">{isPartial ? "2025 Estimate" : "2025 Actual"}</div>
              <div className="font-mono text-base font-semibold text-white whitespace-nowrap">
                QAR {(total2025 / 1e6).toFixed(1)}M
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 mb-0.5 whitespace-nowrap">2030 Forecast</div>
              <div className="font-mono text-base font-semibold text-blue-400 whitespace-nowrap">
                QAR {(total2030 / 1e6).toFixed(1)}M
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 mb-0.5 whitespace-nowrap">Savings opportunity</div>
              <div className="font-mono text-base font-semibold text-green-400 whitespace-nowrap">
                QAR {(prizeTotal / 1e6).toFixed(1)}M/yr
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tab nav */}
      <div className="border-b border-gray-700 px-6">
        <div className="max-w-7xl mx-auto flex gap-0">
          {(["readme", "dashboard"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === t
                  ? "border-blue-500 text-white"
                  : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
            >
              {t === "dashboard" ? "Dashboard" : "How it works"}
            </button>
          ))}
        </div>
      </div>

      {/* README tab */}
      {tab === "readme" && <ReadmeTab />}

      {/* Dashboard tab */}
      {tab === "dashboard" && (
        <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
          {/* Disclaimer */}
          <div className="bg-gray-800/60 border border-gray-700 rounded-lg px-4 py-2.5 text-xs text-gray-400 flex items-center gap-2">
            <span className="text-blue-400 shrink-0">ⓘ</span>
            <span>
              <strong className="text-gray-300">Portfolio demo.</strong> All data is synthetic. Forecast uses deterministic arithmetic — no AI model call at runtime. Commentary is AI-drafted; human review required before management use.
            </span>
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-12 gap-5">
            {/* Tree + Scenario toggle — left */}
            <div className="col-span-4 space-y-4">
              <CostTree
                tree={treeWithForecast}
                selectedPath={selectedNode}
                onSelect={setSelectedNode}
              />
              <ScenarioToggle
                active={activeScenarios}
                onChange={setActiveScenarios}
              />
            </div>

            {/* Chart + Commentary — right */}
            <div className="col-span-8 space-y-5">
              <div className="bg-gray-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-gray-200 uppercase tracking-wider mb-4">
                  {selectedNode && selectedNode !== "Camp Cost"
                    ? selectedNode.split(" > ").slice(-1)[0]
                    : "Total Camp Cost"}{" "}
                  — Actuals + Forecast
                </h3>
                <ForecastChart
                  actuals={data.actuals}
                  scenarios={scenarios}
                  activeScenarios={activeScenarios}
                  selectedNode={selectedNode}
                  monthsActuals={sliders.monthsActuals}
                  estimate2025={estimate2025}
                />
              </div>
              <CommentaryPanel
                commentary={data.commentary}
                selectedNode={selectedNode}
              />
            </div>
          </div>

          {/* Controls + Benchmark */}
          <div className="grid grid-cols-12 gap-5">
            <div className="col-span-4">
              <SliderPanel sliders={sliders} onChange={setSliders} />
            </div>
            <div className="col-span-8">
              <BenchmarkTable
                commentary={data.commentary}
                onSelect={setSelectedNode}
              />
            </div>
          </div>

          {/* Footer */}
          <footer className="text-xs text-gray-600 border-t border-gray-800 pt-4 text-center">
            Data as at {isPartial ? "2025E" : "2025A"} · Driver-based forecast · Synthetic data for portfolio demonstration ·
            AI consolidation layer (Claude Opus/Sonnet) + deterministic recalc (TypeScript) + human review
          </footer>
        </main>
      )}
    </div>
  );
}

"use client";
import { useEffect, useState, useMemo } from "react";
import { AppData, loadData, attachForecast } from "./lib/data";
import { SliderState, DEFAULT_SLIDERS, ForecastResult, TreeNode } from "./lib/types";
import { computeForecast, totalByYear } from "./lib/recalc";
import CostTree from "./components/CostTree";
import ForecastChart from "./components/ForecastChart";
import SliderPanel from "./components/SliderPanel";
import CommentaryPanel from "./components/CommentaryPanel";
import BenchmarkTable from "./components/BenchmarkTable";

export default function Home() {
  const [data, setData] = useState<AppData | null>(null);
  const [sliders, setSliders] = useState<SliderState>(DEFAULT_SLIDERS);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData()
      .then(setData)
      .catch((e) => setError(String(e)));
  }, []);

  const forecast: ForecastResult = useMemo(() => {
    if (!data) return {};
    return computeForecast(data.actuals, data.drivers, sliders);
  }, [data, sliders]);

  const treeWithForecast: TreeNode | null = useMemo(() => {
    if (!data) return null;
    const flaggedPaths = new Set(data.commentary.map((c) => c.node));
    return attachForecast(data.tree, forecast, flaggedPaths);
  }, [data, forecast]);

  const totals = useMemo(() => {
    if (!data) return [];
    return totalByYear(data.actuals, forecast);
  }, [data, forecast]);

  const total2025 = totals.find((r) => r.year === 2025)?.actual ?? 0;
  const total2030 = totals.find((r) => r.year === 2030)?.forecast ?? 0;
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

  if (!data || !treeWithForecast) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-500">
        Loading…
      </div>
    );
  }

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
              Qatar operations · QAR · 2021A–2025A + 2026F–2030F · Housing + Catering + Camp Services
            </p>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <div className="text-right">
              <div className="text-gray-400 text-xs">2025 Actual</div>
              <div className="font-mono text-white">
                QAR {(total2025 / 1e6).toFixed(1)}M
              </div>
            </div>
            <div className="text-right">
              <div className="text-gray-400 text-xs">2030 Forecast</div>
              <div className="font-mono text-blue-400">
                QAR {(total2030 / 1e6).toFixed(1)}M
              </div>
            </div>
            <div className="text-right">
              <div className="text-gray-400 text-xs">Indicative prize</div>
              <div className="font-mono text-green-400">
                QAR {(prizeTotal / 1e6).toFixed(1)}M/yr
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Disclaimer */}
        <div className="bg-yellow-900/20 border border-yellow-700/40 rounded-lg px-4 py-2 text-xs text-yellow-300">
          <strong>Portfolio demo.</strong> All data is synthetic. Forecast is
          driver-based with deterministic arithmetic — no AI model call at runtime.
          Commentary is AI-drafted; human review required before management use.
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-12 gap-5">
          {/* Tree — left */}
          <div className="col-span-4">
            <CostTree
              tree={treeWithForecast}
              selectedPath={selectedNode}
              onSelect={setSelectedNode}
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
                forecast={forecast}
                selectedNode={selectedNode}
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
          Data as at 2025A · Driver-based forecast · Synthetic data for portfolio demonstration ·
          AI consolidation layer (Claude Opus/Sonnet) + deterministic recalc (TypeScript) + human review
        </footer>
      </main>
    </div>
  );
}

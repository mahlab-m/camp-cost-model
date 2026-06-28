"use client";
import { SliderState, DEFAULT_SLIDERS } from "../lib/types";

interface Props {
  sliders: SliderState;
  onChange: (s: SliderState) => void;
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  note,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  note?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">{label}</span>
        <span className="font-mono text-white">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-blue-500"
      />
      {note && <p className="text-xs text-gray-600">{note}</p>}
    </div>
  );
}

export default function SliderPanel({ sliders, onChange }: Props) {
  const set = (key: keyof SliderState, val: number) =>
    onChange({ ...sliders, [key]: val });

  const isPartialYear = sliders.monthsActuals < 12;

  return (
    <div className="bg-gray-800 rounded-xl p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">
          Volume Assumptions
        </h3>
        <p className="text-xs text-gray-500 -mt-3">Flex headcount &amp; occupancy — use scenarios to flex rates</p>
        <button
          onClick={() => onChange(DEFAULT_SLIDERS)}
          className="text-xs text-blue-400 hover:text-blue-300"
        >
          Reset
        </button>
      </div>

      <Slider
        label="Months of 2026 actuals"
        value={sliders.monthsActuals}
        min={1}
        max={12}
        step={1}
        format={(v) => v === 12 ? 'Full year' : `${v} of 12 months`}
        onChange={(v) => set("monthsActuals", v)}
        note={isPartialYear
          ? `2026 is an estimate: ${sliders.monthsActuals} months of confirmed data + ${12 - sliders.monthsActuals} months projected from contract rates`
          : "Set below 12 to simulate a mid-year view — 2026 becomes a part-year estimate"
        }
      />

      <div className="border-t border-gray-700" />

      <Slider
        label="Occupancy"
        value={sliders.occupancyPct}
        min={0.5}
        max={1.0}
        step={0.01}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(v) => set("occupancyPct", v)}
      />
      <Slider
        label="Worker headcount"
        value={sliders.headcountWorkers}
        min={400}
        max={1200}
        step={50}
        format={(v) => v.toLocaleString()}
        onChange={(v) => set("headcountWorkers", v)}
      />
      <Slider
        label="Staff headcount"
        value={sliders.headcountStaff}
        min={250}
        max={800}
        step={25}
        format={(v) => v.toLocaleString()}
        onChange={(v) => set("headcountStaff", v)}
      />
      <Slider
        label="Meal rate multiplier"
        value={sliders.mealPrice}
        min={0.70}
        max={1.30}
        step={0.05}
        format={(v) => `${(v * 100).toFixed(0)}%`}
        onChange={(v) => set("mealPrice", v)}
      />

      <p className="text-xs text-gray-600 border-t border-gray-700 pt-3">
        Escalation rates locked to contract terms. Use scenario toggle to flex.
      </p>
    </div>
  );
}

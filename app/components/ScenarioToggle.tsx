"use client";
import { Scenario } from "../lib/types";

interface Props {
  active: Set<Scenario>;
  onChange: (s: Set<Scenario>) => void;
}

const SCENARIOS: { id: Scenario; label: string; desc: string; color: string }[] = [
  {
    id: "base",
    label: "Base",
    desc: "Current contract rates, rising each year as agreed",
    color: "blue",
  },
  {
    id: "optimised",
    label: "Optimised",
    desc: "Switch to lower-priced supplier quotes when contracts come up for renewal",
    color: "green",
  },
  {
    id: "stressed",
    label: "Stressed",
    desc: "Costs rise faster than expected, with a bigger housing spike at renewal",
    color: "red",
  },
];

const COLOR_STYLES: Record<string, { active: string; dot: string }> = {
  blue:  { active: "bg-blue-600/20 border-blue-500 text-blue-300",  dot: "bg-blue-400" },
  green: { active: "bg-green-600/20 border-green-500 text-green-300", dot: "bg-green-400" },
  red:   { active: "bg-red-600/20 border-red-500 text-red-300",    dot: "bg-red-400" },
};

export default function ScenarioToggle({ active, onChange }: Props) {
  function toggle(id: Scenario) {
    if (id === "base") return; // base always on
    const next = new Set(active);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  }

  return (
    <div className="bg-gray-800 rounded-xl p-5 space-y-3">
      <div className="text-sm font-semibold text-gray-200 uppercase tracking-wider">
        Scenarios
      </div>
      <div className="space-y-2">
        {SCENARIOS.map((s) => {
          const isActive = active.has(s.id);
          const styles = COLOR_STYLES[s.color];
          const isBase = s.id === "base";
          return (
            <button
              key={s.id}
              onClick={() => toggle(s.id)}
              disabled={isBase}
              className={`w-full text-left px-3 py-2.5 rounded-lg border transition-all ${
                isActive
                  ? styles.active + " border"
                  : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-400"
              } ${isBase ? "cursor-default" : "cursor-pointer"}`}
            >
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full shrink-0 ${isActive ? styles.dot : "bg-gray-600"}`} />
                <span className="text-sm font-medium">{s.label}</span>
                {isBase && (
                  <span className="text-xs text-gray-600 ml-1">(always on)</span>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-0.5 pl-4">{s.desc}</div>
            </button>
          );
        })}
      </div>
      <div className="text-xs text-gray-600 pt-1 border-t border-gray-700">
        Contracts renew: Catering 2026 · Housing 2027
      </div>
    </div>
  );
}

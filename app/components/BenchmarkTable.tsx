"use client";
import { Commentary } from "../lib/types";

interface Props {
  commentary: Commentary[];
  onSelect: (node: string) => void;
}

export default function BenchmarkTable({ commentary, onSelect }: Props) {
  const sorted = [...commentary].sort(
    (a, b) => b.size_of_prize_qar - a.size_of_prize_qar
  );

  const pct = (inc: number, rfq: number) =>
    `+${((inc / rfq - 1) * 100).toFixed(0)}%`;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-800 tracking-wider mb-4">
        Cost Flags - Where We Are Paying Above Market
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-600 border-b border-gray-200 text-left">
              <th className="pb-2 pr-4 font-medium w-1/3">Cost item</th>
              <th className="pb-2 pr-4 font-medium text-right whitespace-nowrap">Current rate</th>
              <th className="pb-2 pr-4 font-medium text-right whitespace-nowrap">Market quote</th>
              <th className="pb-2 pr-4 font-medium text-right whitespace-nowrap">% above</th>
              <th className="pb-2 font-medium text-right whitespace-nowrap">Annual saving</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr
                key={c.node}
                className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer"
                onClick={() => onSelect(c.node)}
              >
                <td className="py-2 pr-4 text-gray-800 max-w-xs">
                  <span className="text-amber-600 mr-1">⚑</span>
                  {c.node.split(" > ").slice(-2).join(" › ")}
                </td>
                <td className="py-2 pr-4 text-right font-mono text-gray-700">
                  {c.rate_incumbent.toLocaleString()}
                </td>
                <td className="py-2 pr-4 text-right font-mono text-green-700">
                  {c.rate_rfq.toLocaleString()}
                </td>
                <td className="py-2 pr-4 text-right font-mono text-red-700">
                  {pct(c.rate_incumbent, c.rate_rfq)}
                </td>
                <td className="py-2 text-right font-mono text-gray-900">
                  QAR {(c.size_of_prize_qar / 1_000_000).toFixed(2)}M
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="text-gray-800 font-semibold">
              <td colSpan={4} className="pt-3 text-right pr-4">
                Total annual saving
              </td>
              <td className="pt-3 text-right font-mono">
                QAR{" "}
                {(
                  sorted.reduce((s, c) => s + c.size_of_prize_qar, 0) / 1_000_000
                ).toFixed(1)}
                M
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-gray-600 mt-3">
        Savings = annual volume × (current rate - market quote). Human review required before presenting to management.
      </p>
    </div>
  );
}

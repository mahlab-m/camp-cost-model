"use client";

// ── Static SVG cost tree ───────────────────────────────────────────────────────
// MECE consulting framework style: left-to-right branches
// Flagged nodes shown in amber

const FLAGGED = new Set([
  "Camp B Rent/Lease",
  "Camp C Rent/Lease",
  "Camp D Rent/Lease",
  "Executive Dining",
  "Camp A Staff Meals",
  "Camp B Staff Meals",
  "Camp C Standard Meals",
  "Camp D Standard Meals",
]);

interface TreeItem {
  label: string;
  children?: TreeItem[];
}

const TREE: TreeItem[] = [
  {
    label: "Housing",
    children: [
      {
        label: "Camp A",
        children: [
          { label: "Camp A Rent/Lease" },
          { label: "Utilities" },
          { label: "Maintenance (AC)" },
          { label: "Maintenance (General)" },
        ],
      },
      {
        label: "Camp B",
        children: [
          { label: "Camp B Rent/Lease" },
          { label: "Utilities" },
          { label: "Maintenance (AC)" },
          { label: "Maintenance (General)" },
        ],
      },
      {
        label: "Camp C",
        children: [
          { label: "Camp C Rent/Lease" },
          { label: "Utilities" },
          { label: "Maintenance (AC)" },
          { label: "Maintenance (General)" },
        ],
      },
      {
        label: "Camp D",
        children: [
          { label: "Camp D Rent/Lease" },
          { label: "Utilities" },
          { label: "Maintenance (AC)" },
          { label: "Maintenance (General)" },
        ],
      },
    ],
  },
  {
    label: "Catering",
    children: [
      {
        label: "Camp A",
        children: [{ label: "Executive Dining" }, { label: "Camp A Staff Meals" }],
      },
      { label: "Camp B", children: [{ label: "Camp B Staff Meals" }] },
      { label: "Camp C", children: [{ label: "Camp C Standard Meals" }] },
      { label: "Camp D", children: [{ label: "Camp D Standard Meals" }] },
    ],
  },
  {
    label: "Camp Services",
    children: [
      { label: "Security" },
      { label: "Cleaning" },
      { label: "Laundry" },
      { label: "Pest Control" },
      { label: "Waste Management" },
    ],
  },
];

// Layout constants — wider columns, full container width
const ROOT_X = 24;
const ROOT_Y = 680;  // vertically centred on the tree's l1 range
const COL_W = 230;
const ROW_H = 40;
const NODE_W = 185;
const NODE_H = 28;
const R = 4;

interface LayoutNode {
  label: string;
  x: number;
  y: number;
  flagged: boolean;
  parentX?: number;
  parentY?: number;
}

function buildLayout(): LayoutNode[] {
  const nodes: LayoutNode[] = [];

  // Root
  nodes.push({ label: "Camp Cost", x: ROOT_X, y: ROOT_Y, flagged: false });

  let globalY = 40;

  TREE.forEach((l1) => {
    const l1Children = l1.children ?? [];
    // Count total leaves under l1
    const leafCount = l1Children.reduce(
      (s, l2) => s + (l2.children ? l2.children.length : 1),
      0
    );
    const l1Height = Math.max(leafCount, 1) * ROW_H;
    const l1Y = globalY + l1Height / 2 - NODE_H / 2;

    nodes.push({
      label: l1.label,
      x: ROOT_X + COL_W,
      y: l1Y,
      flagged: false,
      parentX: ROOT_X + NODE_W,
      parentY: ROOT_Y + NODE_H / 2,
    });

    let l2Y = globalY;

    l1Children.forEach((l2) => {
      const l2Children = l2.children ?? [];
      const l2Count = l2Children.length || 1;
      const l2Height = l2Count * ROW_H;
      const l2CenterY = l2Y + l2Height / 2 - NODE_H / 2;

      if (l2Children.length > 0) {
        nodes.push({
          label: l2.label,
          x: ROOT_X + COL_W * 2,
          y: l2CenterY,
          flagged: false,
          parentX: ROOT_X + COL_W + NODE_W,
          parentY: l1Y + NODE_H / 2,
        });

        l2Children.forEach((l3, idx) => {
          nodes.push({
            label: l3.label,
            x: ROOT_X + COL_W * 3,
            y: l2Y + idx * ROW_H,
            flagged: FLAGGED.has(l3.label),
            parentX: ROOT_X + COL_W * 2 + NODE_W,
            parentY: l2CenterY + NODE_H / 2,
          });
        });

        l2Y += l2Count * ROW_H;
      } else {
        // Leaf at L2 level
        nodes.push({
          label: l2.label,
          x: ROOT_X + COL_W * 2,
          y: l2CenterY,
          flagged: FLAGGED.has(l2.label),
          parentX: ROOT_X + COL_W + NODE_W,
          parentY: l1Y + NODE_H / 2,
        });
        l2Y += ROW_H;
      }
    });

    globalY += l1Height + 20;
  });

  return nodes;
}

function CostTreeSVG() {
  const nodes = buildLayout();
  const svgH = Math.max(...nodes.map((n) => n.y)) + NODE_H + 20;
  const svgW = ROOT_X + COL_W * 3 + NODE_W + 20;

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      width="100%"
      style={{ width: "100%", height: "auto" }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Connector lines */}
      {nodes
        .filter((n) => n.parentX !== undefined)
        .map((n, i) => (
          <path
            key={`line-${i}`}
            d={`M ${n.parentX} ${n.parentY} C ${n.parentX! + 30} ${n.parentY}, ${n.x - 30} ${n.y + NODE_H / 2}, ${n.x} ${n.y + NODE_H / 2}`}
            fill="none"
            stroke="#374151"
            strokeWidth="1"
          />
        ))}

      {/* Nodes */}
      {nodes.map((n, i) => {
        const isRoot = n.label === "Camp Cost";
        const isL1 = ["Housing", "Catering", "Camp Services"].includes(n.label);
        const fill = n.flagged
          ? "#92400e"
          : isRoot
          ? "#1e3a5f"
          : isL1
          ? "#1e3a5f"
          : "#1f2937";
        const stroke = n.flagged
          ? "#f59e0b"
          : isRoot || isL1
          ? "#3b82f6"
          : "#374151";
        const textColor = n.flagged ? "#fcd34d" : isRoot || isL1 ? "#93c5fd" : "#d1d5db";

        return (
          <g key={`node-${i}`}>
            <rect
              x={n.x}
              y={n.y}
              width={NODE_W}
              height={NODE_H}
              rx={R}
              fill={fill}
              stroke={stroke}
              strokeWidth={isRoot || isL1 ? 1.5 : 1}
            />
            {n.flagged && (
              <text
                x={n.x + 8}
                y={n.y + NODE_H / 2 + 4}
                fontSize={10}
                fill="#f59e0b"
              >
                ⚑
              </text>
            )}
            <text
              x={n.x + (n.flagged ? 20 : 8)}
              y={n.y + NODE_H / 2 + 4}
              fontSize={isRoot ? 11 : 9.5}
              fontWeight={isRoot || isL1 ? "600" : "400"}
              fill={textColor}
            >
              {n.label}
            </text>
          </g>
        );
      })}

      {/* Legend — two rows to avoid overlap */}
      <g transform={`translate(${svgW - 210}, ${svgH - 56})`}>
        <rect x={0} y={0} width={200} height={48} rx={4} fill="#111827" stroke="#374151" />
        <rect x={10} y={9} width={13} height={13} rx={2} fill="#92400e" stroke="#f59e0b" />
        <text x={29} y={19} fontSize={10} fill="#9ca3af">⚑ Rate above market quote</text>
        <rect x={10} y={28} width={13} height={13} rx={2} fill="#1e3a5f" stroke="#3b82f6" />
        <text x={29} y={38} fontSize={10} fill="#9ca3af">Category / sub-category</text>
      </g>
    </svg>
  );
}

// ── Architecture card ─────────────────────────────────────────────────────────
function ArchCard({
  step,
  title,
  lines,
  color,
}: {
  step: string;
  title: string;
  lines: string[];
  color: string;
}) {
  return (
    <div className={`bg-gray-800 rounded-xl p-5 border-l-4 ${color}`}>
      <div className="text-xs text-gray-500 mb-1">{step}</div>
      <div className="text-sm font-semibold text-white mb-2">{title}</div>
      {lines.map((l, i) => (
        <p key={i} className="text-xs text-gray-400 leading-relaxed">
          {l}
        </p>
      ))}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ReadmeTab() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-10">

      {/* Positioning line */}
      <div className="border-l-4 border-blue-500 pl-5">
        <h2 className="text-xl font-semibold text-white mb-2">
          Camp Cost Driver-Based Budgeting Tree
        </h2>
        <p className="text-sm text-gray-400 leading-relaxed max-w-3xl">
          AI-assisted consolidation that turns weeks of messy ERP exports and contract PDFs
          into a clean, audit-trailed cost tree — with a five-year scenario forecast to show
          exactly what switching to lower-priced suppliers at each contract renewal would save.
        </p>
      </div>

      {/* What this is */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          What this is
        </h3>
        <p className="text-sm text-gray-300 leading-relaxed max-w-3xl">
          A camp operation spanning four sites generates five years of SAP GL exports across
          dozens of cost centres, vendor contracts buried in 25-page PDFs, and a budget file
          that doesn&apos;t reconcile to the GL. Getting from that raw data to a clean,
          node-mapped driver tree — the foundation of any credible five-year forecast — is
          normally two to three weeks of Power Query, VLOOKUP, and SUMIFS. This piece shows
          what changes when AI handles that step.
        </p>
        <p className="text-sm text-gray-300 leading-relaxed max-w-3xl">
          The AI role is specific: it reads 1,111 GL rows with ambiguous narrations and maps
          each one to a node in the cost tree, using GL code, cost centre, vendor name, and
          document text as signals. It extracts rate schedules buried at page 17 of a contract
          PDF and returns a structured rate table. It drafts first-pass commentary on nodes
          where the incumbent rate exceeds the RFQ benchmark. <strong className="text-white">
          The AI does no arithmetic.</strong> Every number — actuals, forecast, prize sizing —
          is computed deterministically in Python or TypeScript. The AI output carries a full
          audit trail (which signals fired, where it was ambiguous) and is flagged for human
          review on every surface.
        </p>
      </div>

      {/* Architecture */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Architecture
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ArchCard
            step="Step 1 — runs once, offline"
            title="AI Consolidation"
            color="border-blue-500"
            lines={[
              "Claude Opus reads the GL exports, contract PDFs, and budget files. It proposes lookup tables (GL→category, cost centre→camp, vendor→service) and maps every transaction to a node in the cost tree.",
              "Each mapped row carries inference signals (which fields fired) and an ambiguity note where the row was genuinely unclear — mixed lines, unallocated cost centres, reclass narrations.",
            ]}
          />
          <ArchCard
            step="Step 2 — deterministic, milliseconds"
            title="Roll-up & Forecast"
            color="border-green-500"
            lines={[
              "Python sums the mapped rows into a hierarchical tree and writes the Excel workbook with live formulas. TypeScript runs the same logic in the browser — same input always gives the same output, no model call at runtime.",
              "The forecast applies contract-specific escalation rates per category, models rate changes at each contract renewal year, and shows three scenarios: Base, Optimised (re-tender at RFQ), and Stressed.",
            ]}
          />
          <ArchCard
            step="Step 3 — before management use"
            title="Human Review"
            color="border-amber-500"
            lines={[
              "All AI-proposed mappings sit in a reviewable JSON file. Any row can be overridden. Commentary notes are flagged as AI-drafted on every surface in the app and on every slide.",
              "The audit trail exists precisely so a reviewer can check and challenge any mapping before numbers reach a budget presentation. The model structures; the finance team owns.",
            ]}
          />
        </div>
      </div>

      {/* Cost tree */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Cost tree — scope and structure
        </h3>
        <p className="text-xs text-gray-500 max-w-2xl">
          Qatar operations only · QAR · 26 leaf nodes · materiality floor QAR 500k ·
          amber nodes are above RFQ benchmark rate
        </p>
        <div className="bg-gray-800 rounded-xl p-4 overflow-x-auto">
          <CostTreeSVG />
        </div>
      </div>

      {/* How to read */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          How to read the dashboard
        </h3>
        <ul className="space-y-2 text-sm text-gray-400 max-w-2xl">
          <li className="flex gap-3">
            <span className="text-blue-400 shrink-0">①</span>
            <span><strong className="text-gray-200">Click any node</strong> in the cost tree to drill into it — the chart updates to show that node&apos;s actuals and forecast across all active scenarios.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-400 shrink-0">②</span>
            <span><strong className="text-gray-200">Scenario toggle</strong> switches between Base (costs as agreed in current contracts), Optimised (switch to lower-priced supplier quotes when contracts renew — shows the savings as a step down in the line), and Stressed (costs rise faster, with a housing spike at renewal). Base is always on; the others overlay as dashed lines.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-400 shrink-0">③</span>
            <span><strong className="text-gray-200">Sliders</strong> flex volume assumptions — occupancy, headcount, meal rate. Escalation rates are locked to contract terms and controlled via scenarios, not sliders.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-400 shrink-0">④</span>
            <span><strong className="text-gray-200">Months of actuals</strong> simulates working with a part-year dataset. Set it to 6, for example, to see what the dashboard looks like in June — 2025 flips from confirmed actuals to an estimate (six months of real data, plus the remaining six months projected from contract rates and volumes).</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-400 shrink-0">⑤</span>
            <span><strong className="text-gray-200">Cost flags table</strong> lists every area where we are paying above what a competing supplier quoted. The annual savings column shows how much we would save per year at current volumes if we switched — this is the same gap you see between the Base and Optimised forecast lines.</span>
          </li>
        </ul>
      </div>

      <div className="text-xs text-gray-600 border-t border-gray-800 pt-4">
        Synthetic data · Portfolio demonstration · All AI outputs flagged for human review
      </div>
    </div>
  );
}

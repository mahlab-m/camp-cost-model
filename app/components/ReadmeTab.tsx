"use client";

// Static SVG cost tree
// MECE consulting framework style: left-to-right branches
// Pure structural diagram - no benchmark flags (those live on the Dashboard)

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

// Layout constants - wider columns, full container width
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
  parentX?: number;
  parentY?: number;
}

function buildLayout(): LayoutNode[] {
  const nodes: LayoutNode[] = [];

  nodes.push({ label: "Camp Cost", x: ROOT_X, y: ROOT_Y });

  let globalY = 40;

  TREE.forEach((l1) => {
    const l1Children = l1.children ?? [];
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
          parentX: ROOT_X + COL_W + NODE_W,
          parentY: l1Y + NODE_H / 2,
        });

        l2Children.forEach((l3, idx) => {
          nodes.push({
            label: l3.label,
            x: ROOT_X + COL_W * 3,
            y: l2Y + idx * ROW_H,
            parentX: ROOT_X + COL_W * 2 + NODE_W,
            parentY: l2CenterY + NODE_H / 2,
          });
        });

        l2Y += l2Count * ROW_H;
      } else {
        nodes.push({
          label: l2.label,
          x: ROOT_X + COL_W * 2,
          y: l2CenterY,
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
            stroke="#D1D5DB"
            strokeWidth="1"
          />
        ))}

      {/* Nodes */}
      {nodes.map((n, i) => {
        const isRoot = n.label === "Camp Cost";
        const isL1 = ["Housing", "Catering", "Camp Services"].includes(n.label);
        const isL2 = !isRoot && !isL1 && n.x === ROOT_X + COL_W * 2;
        const fill = isRoot || isL1 ? "#DBEAFE" : isL2 ? "#EFF6FF" : "#F9FAFB";
        const stroke = isRoot || isL1 ? "#3B82F6" : isL2 ? "#93C5FD" : "#D1D5DB";
        const textColor = isRoot || isL1 ? "#1E3A8A" : isL2 ? "#1E40AF" : "#374151";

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
            <text
              x={n.x + 8}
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
    </svg>
  );
}

// Architecture card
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
    <div className={`bg-white shadow-sm rounded-xl p-5 border-l-4 ${color}`}>
      <div className="text-xs text-gray-700 mb-1">{step}</div>
      <div className="text-sm font-semibold text-gray-900 mb-2">{title}</div>
      <div className="space-y-2">
        {lines.map((l, i) => (
          <p key={i} className="text-sm text-gray-600 leading-relaxed">
            {l}
          </p>
        ))}
      </div>
    </div>
  );
}

// Main component
export default function ReadmeTab() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-10">

      {/* Positioning line */}
      <div className="border-l-4 border-blue-500 pl-5">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Camp Cost Driver-Based Budgeting Tree
        </h2>
        <p className="text-sm text-gray-600 leading-relaxed max-w-3xl">
          AI-assisted consolidation that turns weeks of scattered cost records and supplier contracts
          into a clean, structured cost tree - with a five-year scenario forecast showing
          exactly what switching to a lower-priced supplier at each contract renewal would save.
        </p>
      </div>

      {/* What this is */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 tracking-wider">
          What This Is
        </h3>
        <p className="text-sm text-gray-700 leading-relaxed max-w-3xl">
          A camp operation spanning four sites generates five years of cost records across
          dozens of cost categories, supplier contracts buried in lengthy documents, and a budget
          file that does not match the cost records. Getting from that raw data to a clean,
          cost-mapped tree - the foundation of any credible five-year forecast - is
          normally two to three weeks of manual spreadsheet work. It is not analytical work.
          It is data preparation. And it has to happen before any actual thinking starts.
          This piece shows what changes when AI handles that step.
        </p>
        <p className="text-sm text-gray-700 leading-relaxed max-w-3xl">
          The AI role is specific: it reads 1,111 cost entries with vague descriptions and maps
          each one to the right place in the cost tree, using cost codes, cost category, supplier
          name, and description text as signals. It extracts rate schedules buried in contract
          documents and returns a structured table of rates. It drafts a first-pass note on each
          area where the current rate exceeds what a competing supplier quoted.{" "}
          <strong className="text-gray-900">
          The AI does no arithmetic.</strong> Every number - actuals, forecast, savings opportunity -
          is calculated by the same formula every time, with no model involved.
        </p>
      </div>

      {/* Architecture */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 tracking-wider">
          Architecture
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ArchCard
            step="Step 1 - runs once, at setup"
            title="AI Consolidation"
            color="border-blue-500"
            lines={[
              "The AI reads the cost records, contract documents, and budget files. It proposes category mappings - which entries belong to which part of the cost tree, which cost centre maps to which camp, which supplier provides which service.",
              "Each mapped entry notes why that call was made, and flags anything genuinely unclear - entries that cover multiple services, or cost records with no obvious home in the tree.",
            ]}
          />
          <ArchCard
            step="Step 2 - recalculates instantly"
            title="Roll-up and Forecast"
            color="border-green-600"
            lines={[
              "The calculation layer sums the mapped entries into a cost tree and applies contracted rates to build the forecast. Same inputs always give the same outputs - no AI is involved in the numbers.",
              "The forecast applies the right escalation rate for each cost category, models how rates change at each contract renewal, and runs three scenarios: Base (current contracts), Optimised (switching to a lower-priced supplier at renewal), and Stressed (costs rise faster, with a housing spike at renewal).",
            ]}
          />
          <ArchCard
            step="Step 3 - required before use"
            title="Human Review"
            color="border-amber-500"
            lines={[
              "All AI-proposed mappings are stored in a file that can be reviewed and overridden before any number reaches a forecast. No mapping is treated as final until a person has checked it.",
              "Commentary notes are marked as AI-drafted on every screen. The AI identifies the pattern; the finance team decides whether to act on it.",
            ]}
          />
        </div>
      </div>

      {/* Cost tree */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 tracking-wider">
          Cost Tree - Scope and Structure
        </h3>
        <p className="text-xs text-gray-600 max-w-2xl">
          Qatar operations · QAR · 26 cost items · items below QAR 500k excluded
        </p>
        <div className="bg-white border border-gray-200 rounded-xl p-4 overflow-x-auto">
          <CostTreeSVG />
        </div>
      </div>

      {/* How to read */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-700 tracking-wider">
          How to Read the Dashboard
        </h3>
        <ul className="space-y-2 text-sm text-gray-600 max-w-2xl">
          <li className="flex gap-3">
            <span className="text-blue-600 shrink-0">①</span>
            <span><strong className="text-gray-800">Click any node</strong> in the cost tree to drill into it - the chart updates to show that node&apos;s actuals and forecast across all active scenarios.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-600 shrink-0">②</span>
            <span><strong className="text-gray-800">Scenario toggle</strong> switches between Base (costs as agreed in current contracts), Optimised (switch to a lower-priced supplier when contracts renew - the saving shows as a step down in the forecast line), and Stressed (costs rise faster, with a housing spike at the 2027 renewal). Base is always on; the others overlay as dashed lines.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-600 shrink-0">③</span>
            <span><strong className="text-gray-800">Sliders</strong> flex volume assumptions - occupancy, headcount, meal rate. Escalation rates are locked to contract terms and controlled via scenarios, not sliders.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-blue-600 shrink-0">④</span>
            <span><strong className="text-gray-800">Cost flags table</strong> lists every area where we are paying above what a competing supplier quoted. The annual savings column shows how much we would save per year at current volumes if we switched - this is the same gap you see between the Base and Optimised forecast lines.</span>
          </li>
        </ul>
      </div>

      <div className="text-xs text-gray-600 border-t border-gray-200 pt-4">
        Synthetic data · Numbers are illustrative
      </div>
    </div>
  );
}

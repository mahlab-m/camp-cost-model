import { TreeNode, DriverTables, Commentary, ForecastResult } from "./types";

export interface AppData {
  tree: TreeNode;
  actuals: Record<string, Record<string, number>>;
  drivers: DriverTables;
  commentary: Commentary[];
}

let _cache: AppData | null = null;

export async function loadData(): Promise<AppData> {
  if (_cache) return _cache;

  const [treeRes, actualsRes, driversRes, commentaryRes] = await Promise.all([
    fetch("/data/tree_structure.json"),
    fetch("/data/actuals.json"),
    fetch("/data/driver_tables.json"),
    fetch("/data/commentary.json"),
  ]);

  const [treeJson, actuals, drivers, commentary] = await Promise.all([
    treeRes.json(),
    actualsRes.json(),
    driversRes.json(),
    commentaryRes.json(),
  ]);

  _cache = { tree: treeJson.root, actuals, drivers, commentary };
  return _cache;
}

export function fmt(qar: number): string {
  if (Math.abs(qar) >= 1_000_000) return `QAR ${(qar / 1_000_000).toFixed(1)}M`;
  if (Math.abs(qar) >= 1_000) return `QAR ${(qar / 1_000).toFixed(0)}K`;
  return `QAR ${qar.toFixed(0)}`;
}

/** Walk the tree and attach forecast values from a ForecastResult map. */
export function attachForecast(node: TreeNode, forecast: ForecastResult, flaggedPaths: Set<string>): TreeNode {
  const forecastVals = forecast[node.path];
  const flagged = flaggedPaths.has(node.path);
  return {
    ...node,
    forecast: forecastVals,
    flagged,
    children: node.children.map((c) => attachForecast(c, forecast, flaggedPaths)),
  };
}

/** Flatten all leaf nodes from a tree. */
export function flatLeaves(node: TreeNode): TreeNode[] {
  if (node.is_leaf) return [node];
  return node.children.flatMap(flatLeaves);
}

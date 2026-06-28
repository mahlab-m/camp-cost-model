"use client";
import { useState } from "react";
import { TreeNode } from "../lib/types";
import { fmt } from "../lib/data";

interface Props {
  node: TreeNode;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  depth?: number;
}


function NodeRow({ node, selectedPath, onSelect, depth = 0 }: Props) {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = node.children.length > 0;
  const isSelected = selectedPath === node.path;

  const latest = node.actuals["2025"] ?? 0;
  const fcst2030 = node.forecast?.["2030"];
  const delta = fcst2030 !== undefined ? ((fcst2030 / latest - 1) * 100).toFixed(0) : null;

  return (
    <div>
      <div
        className={`flex items-center gap-1 py-1 px-2 rounded cursor-pointer text-sm transition-colors ${
          isSelected ? "bg-blue-600/30 text-white" : "hover:bg-gray-700/40 text-gray-300"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          onSelect(node.path);
          if (hasChildren) setOpen((o) => !o);
        }}
      >
        <span className="w-4 shrink-0 text-gray-500 text-xs">
          {hasChildren ? (open ? "▾" : "▸") : "·"}
        </span>
        {node.flagged && <span className="text-yellow-400 text-xs mr-1">⚑</span>}
        <span className={`flex-1 truncate ${depth === 0 ? "font-semibold" : ""}`}>
          {node.name}
        </span>
        <span className="ml-2 font-mono text-xs text-gray-400 shrink-0">
          {fmt(latest)}
        </span>
        {delta !== null && (
          <span
            className={`ml-2 font-mono text-xs shrink-0 ${
              Number(delta) > 20 ? "text-red-400" : "text-green-400"
            }`}
          >
            {Number(delta) > 0 ? "+" : ""}
            {delta}%
          </span>
        )}
      </div>
      {hasChildren && open && (
        <div>
          {node.children.map((child) => (
            <NodeRow
              key={child.path}
              node={child}
              selectedPath={selectedPath}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface TreePanelProps {
  tree: TreeNode;
  selectedPath: string | null;
  onSelect: (path: string) => void;
}

export default function CostTree({ tree, selectedPath, onSelect }: TreePanelProps) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 overflow-y-auto max-h-[600px]">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">
          Cost Tree
        </h3>
        <span className="text-xs text-gray-500">2025 actuals → 2030 forecast</span>
      </div>
      <NodeRow node={tree} selectedPath={selectedPath} onSelect={onSelect} depth={0} />
      <p className="text-xs text-gray-600 mt-4 px-2">⚑ = paying above market quote</p>
    </div>
  );
}

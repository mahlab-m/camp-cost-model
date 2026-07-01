"use client";
import { useState } from "react";
import { TreeNode } from "../lib/types";
import { fmt } from "../lib/data";

interface RowProps {
  node: TreeNode;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  depth?: number;
  forceOpen?: boolean;
  onManualToggle?: () => void;
}

function NodeRow({ node, selectedPath, onSelect, depth = 0, forceOpen, onManualToggle }: RowProps) {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = node.children.length > 0;
  const isSelected = selectedPath === node.path;
  const isOpen = forceOpen !== undefined ? forceOpen : open;

  const latest = node.actuals["2025"] ?? 0;

  return (
    <div>
      <div
        className={`flex items-center gap-1 py-1 px-2 rounded cursor-pointer text-sm transition-colors ${
          isSelected ? "bg-blue-600/30 text-white" : "hover:bg-gray-700/40 text-gray-300"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          onSelect(node.path);
          if (hasChildren) {
            setOpen((o) => !o);
            onManualToggle?.();
          }
        }}
      >
        <span className="w-4 shrink-0 text-gray-500 text-xs">
          {hasChildren ? (isOpen ? "▾" : "▸") : "·"}
        </span>
        {node.flagged && <span className="text-yellow-400 text-xs mr-1">⚑</span>}
        <span className={`flex-1 truncate ${depth === 0 ? "font-semibold" : ""}`}>
          {node.name}
        </span>
        <span className="ml-2 font-mono text-xs text-gray-400 shrink-0">
          {fmt(latest)}
        </span>
      </div>
      {hasChildren && isOpen && (
        <div>
          {node.children.map((child) => (
            <NodeRow
              key={child.path}
              node={child}
              selectedPath={selectedPath}
              onSelect={onSelect}
              depth={depth + 1}
              forceOpen={forceOpen}
              onManualToggle={onManualToggle}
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
  const [forceOpen, setForceOpen] = useState<boolean | undefined>(undefined);

  return (
    <div className="bg-gray-800 rounded-xl p-4 overflow-y-auto max-h-[600px]">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-semibold text-gray-200 tracking-wider">
          Cost Tree
        </h3>
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setForceOpen(true)}
            className="text-blue-400 hover:text-blue-300"
          >
            Expand all
          </button>
          <span className="text-gray-600">·</span>
          <button
            onClick={() => setForceOpen(false)}
            className="text-blue-400 hover:text-blue-300"
          >
            Collapse
          </button>
        </div>
      </div>
      <NodeRow
        node={tree}
        selectedPath={selectedPath}
        onSelect={onSelect}
        depth={0}
        forceOpen={forceOpen}
        onManualToggle={() => setForceOpen(undefined)}
      />
      <p className="text-xs text-gray-400 mt-4 px-2">⚑ = paying above market quote</p>
    </div>
  );
}

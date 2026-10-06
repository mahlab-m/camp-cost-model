"use client";
import { useState, useRef, useEffect } from "react";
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
          isSelected ? "bg-blue-50 text-gray-900" : "hover:bg-gray-50 text-gray-700"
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
        <span className="w-4 shrink-0 text-gray-600 text-xs">
          {hasChildren ? (isOpen ? "▾" : "▸") : "·"}
        </span>
        {node.flagged && <span className="text-amber-600 text-xs mr-1">⚑</span>}
        <span className={`flex-1 truncate ${depth === 0 ? "font-semibold" : ""}`}>
          {node.name}
        </span>
        <span className="ml-2 font-mono text-xs text-gray-600 shrink-0">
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
  const [showFade, setShowFade] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
    setShowFade(el.scrollHeight > el.clientHeight && !atBottom);
  };

  // Re-check after every render (catches expand/collapse content changes)
  useEffect(() => { checkScroll(); });

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-semibold text-gray-800 tracking-wider">
          Cost Tree
        </h3>
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setForceOpen(true)}
            className="text-blue-600 hover:text-blue-800"
          >
            Expand all
          </button>
          <span className="text-gray-400">·</span>
          <button
            onClick={() => setForceOpen(false)}
            className="text-blue-600 hover:text-blue-800"
          >
            Collapse
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="overflow-y-auto max-h-[380px]"
        >
          <NodeRow
            node={tree}
            selectedPath={selectedPath}
            onSelect={onSelect}
            depth={0}
            forceOpen={forceOpen}
            onManualToggle={() => setForceOpen(undefined)}
          />
          <p className="text-xs text-gray-600 mt-4 px-2">⚑ = paying above market quote</p>
        </div>

        {showFade && (
          <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-white to-transparent pointer-events-none" />
        )}
      </div>
    </div>
  );
}

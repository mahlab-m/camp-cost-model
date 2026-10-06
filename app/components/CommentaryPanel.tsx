"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { Commentary } from "../lib/types";

interface Props {
  commentary: Commentary[];
  selectedNode: string | null;
}

const CHARS_PER_TICK = 1;
const TICK_MS = 33; // ~30 chars/sec

export default function CommentaryPanel({ commentary, selectedNode }: Props) {
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const baked = commentary.find((c) => c.node === selectedNode);

  // Reset stream text when node changes
  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStreaming(false);
    setStreamText(null);
  }, [selectedNode]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const regenerate = useCallback(() => {
    if (!baked?.draft_note) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setStreaming(true);
    setStreamText("");

    const full = baked.draft_note;
    let idx = 0;

    timerRef.current = setInterval(() => {
      idx += CHARS_PER_TICK;
      setStreamText(full.slice(0, idx));
      if (idx >= full.length) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        setStreaming(false);
      }
    }, TICK_MS);
  }, [baked]);

  const displayNote = streamText ?? baked?.draft_note;

  if (!selectedNode) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 text-gray-600 text-sm">
        Select a node in the tree to view commentary.
      </div>
    );
  }

  if (!baked) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-gray-800 tracking-wider">
          Commentary
        </h3>
        <p className="text-gray-600 text-sm">
          No flag on this node - within benchmark.
        </p>
        <div className="text-xs text-gray-600 truncate">{selectedNode}</div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-800 tracking-wider">
            Commentary
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 truncate max-w-xs">
            {selectedNode}
          </p>
        </div>
        <button
          onClick={regenerate}
          disabled={streaming}
          className="text-xs bg-blue-600 hover:bg-blue-500 disabled:bg-gray-300 text-white px-3 py-1.5 rounded shrink-0 transition-colors"
        >
          {streaming ? "Generating…" : "Regenerate"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="bg-gray-50 rounded p-3">
          <div className="text-gray-600 mb-1">2025 Actual</div>
          <div className="font-mono text-gray-900">
            QAR {(baked.actual_2025_qar / 1_000_000).toFixed(1)}M
          </div>
        </div>
        <div className="bg-gray-50 rounded p-3">
          <div className="text-gray-600 mb-1">% above market quote</div>
          <div className="font-mono text-red-700">
            +{((baked.rate_incumbent / baked.rate_rfq - 1) * 100).toFixed(0)}%
          </div>
        </div>
        <div className="bg-gray-50 rounded p-3">
          <div className="text-gray-600 mb-1">Annual saving</div>
          <div className="font-mono text-green-700">
            QAR {(baked.size_of_prize_qar / 1_000_000).toFixed(1)}M/yr
          </div>
        </div>
      </div>

      {displayNote && (
        <div className="text-sm text-gray-700 leading-relaxed border-l-2 border-blue-500 pl-4 min-h-[3rem]">
          {displayNote}
          {streaming && (
            <span className="inline-block w-0.5 h-4 bg-blue-600 ml-0.5 animate-pulse align-middle" />
          )}
        </div>
      )}

      {baked.lever && (
        <div className="text-xs text-gray-600">
          <span className="text-gray-700">Lever: </span>
          {baked.lever}
        </div>
      )}

      <p className="text-xs text-gray-600">
        AI-drafted - human review required before presenting to management.
      </p>
    </div>
  );
}

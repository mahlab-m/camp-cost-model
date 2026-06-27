"use client";
import { useState, useCallback } from "react";
import { Commentary } from "../lib/types";

interface Props {
  commentary: Commentary[];
  selectedNode: string | null;
}

export default function CommentaryPanel({ commentary, selectedNode }: Props) {
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const baked = commentary.find((c) => c.node === selectedNode);

  const regenerate = useCallback(async () => {
    if (!selectedNode) return;
    setStreaming(true);
    setStreamText("");
    setError(null);

    try {
      const res = await fetch("/api/commentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ node_path: selectedNode }),
      });

      if (!res.ok || !res.body) {
        throw new Error(await res.text());
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setStreamText(text);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Streaming failed");
      setStreamText(null);
    } finally {
      setStreaming(false);
    }
  }, [selectedNode]);

  const displayNote = streamText ?? baked?.draft_note;
  const showFlag = baked?.flag_type;

  if (!selectedNode) {
    return (
      <div className="bg-gray-800 rounded-xl p-5 text-gray-500 text-sm">
        Select a node in the tree to view commentary.
      </div>
    );
  }

  if (!baked && !streamText) {
    return (
      <div className="bg-gray-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">
          Commentary
        </h3>
        <p className="text-gray-500 text-sm">
          No flag on this node — within benchmark.
        </p>
        <div className="text-xs text-gray-600 truncate">{selectedNode}</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">
            Commentary
          </h3>
          <p className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">
            {selectedNode}
          </p>
        </div>
        {showFlag && (
          <button
            onClick={regenerate}
            disabled={streaming}
            className="text-xs bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 text-white px-3 py-1.5 rounded shrink-0"
          >
            {streaming ? "Generating…" : "Regenerate"}
          </button>
        )}
      </div>

      {baked && (
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-gray-700/50 rounded p-3">
            <div className="text-gray-400 mb-1">2025 Actual</div>
            <div className="font-mono text-white">
              QAR {(baked.actual_2025_qar / 1_000_000).toFixed(1)}M
            </div>
          </div>
          <div className="bg-gray-700/50 rounded p-3">
            <div className="text-gray-400 mb-1">Premium vs RFQ</div>
            <div className="font-mono text-red-400">
              +{((baked.rate_incumbent / baked.rate_rfq - 1) * 100).toFixed(0)}%
            </div>
          </div>
          <div className="bg-gray-700/50 rounded p-3">
            <div className="text-gray-400 mb-1">Prize</div>
            <div className="font-mono text-green-400">
              QAR {(baked.size_of_prize_qar / 1_000_000).toFixed(1)}M/yr
            </div>
          </div>
        </div>
      )}

      {displayNote && (
        <div className="text-sm text-gray-300 leading-relaxed border-l-2 border-blue-500 pl-4">
          {displayNote}
        </div>
      )}

      {baked?.lever && (
        <div className="text-xs text-gray-400">
          <span className="text-gray-500">Lever: </span>
          {baked.lever}
        </div>
      )}

      {error && (
        <div className="text-xs text-red-400 bg-red-900/20 rounded p-2">{error}</div>
      )}

      <p className="text-xs text-gray-600">
        AI-drafted. Human review required before presenting to management.
      </p>
    </div>
  );
}

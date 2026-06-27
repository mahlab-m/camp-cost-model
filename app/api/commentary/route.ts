import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { node_path } = await req.json();

  if (!node_path) {
    return new Response("Missing node_path", { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      "ANTHROPIC_API_KEY not configured — pre-baked commentary shown above.",
      { status: 503 }
    );
  }

  const client = new Anthropic({ apiKey });

  const prompt = `You are drafting cost commentary for a driver-based budgeting deck.
A senior partner will review and edit before client delivery.

FLAGGED NODE: ${node_path}

Write a crisp 3–4 sentence commentary note for a finance/strategy audience:
1. What rate variance exists and how large (%, not vague)
2. Why it likely persists (contract structure, auto-renewal)
3. The lever (re-RFQ, renegotiation, volume consolidation, demand management)
4. Rough size of the prize at current volume

Tone: factual, consulting register. No hedging. Return ONLY the note text.`;

  const stream = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 400,
    stream: true,
    messages: [{ role: "user", content: prompt }],
  });

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      for await (const event of stream) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          controller.enqueue(encoder.encode(event.delta.text));
        }
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

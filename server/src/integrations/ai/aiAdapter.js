import { env } from "../../config/env.js";

function mockAiResult() {
  const confidence = Number((0.72 + Math.random() * 0.25).toFixed(2));
  return {
    violationType: confidence > 0.86 ? "SIGNAL_JUMP" : "NO_HELMET",
    confidence,
    detectedPlate: confidence > 0.82 ? "MH12AB1234" : "",
    raw: {
      model: "mock-adapter",
      reason: "AI adapter URL not configured",
    },
  };
}

export async function analyzeEvidence({ mediaUrl, metadata }) {
  if (!env.aiAdapterUrl) {
    return mockAiResult();
  }

  const response = await fetch(`${env.aiAdapterUrl}/analyze/violation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mediaUrl,
      metadata: metadata || {},
    }),
  });

  if (!response.ok) {
    throw new Error("AI adapter request failed");
  }

  const payload = await response.json();
  return {
    violationType: payload?.violationType || "",
    confidence: Number(payload?.confidence || 0),
    detectedPlate: payload?.detectedPlate || "",
    raw: payload,
  };
}

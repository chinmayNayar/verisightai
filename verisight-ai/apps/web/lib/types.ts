export type ScanStatus = "queued" | "processing" | "completed" | "failed";

export type RiskLevel = "low" | "medium" | "high";

export interface ScanResult {
  video_id: string;
  ai_probability: number;
  confidence: number;
  explanation: string;
  frame_scores: number[];
  frame_score_avg: number;
  audio_score: number;
  status: ScanStatus;
}

export function getRiskLevel(probability: number): RiskLevel {
  if (probability >= 0.7) return "low";
  if (probability >= 0.4) return "medium";
  return "high";
}

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case "low":
      return "text-green-400";
    case "medium":
      return "text-yellow-400";
    case "high":
      return "text-red-400";
  }
}

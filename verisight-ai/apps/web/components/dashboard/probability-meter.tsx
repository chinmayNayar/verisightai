"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getRiskLevel } from "@/lib/types";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface ProbabilityMeterProps {
  probability: number;
  confidence: number;
  explanation?: string;
}

export function ProbabilityMeter({ probability, confidence, explanation }: ProbabilityMeterProps) {
  const riskLevel = getRiskLevel(probability);

  const getProbabilityColor = (prob: number) => {
    if (prob >= 0.7) return "#22c55e"; // green
    if (prob >= 0.4) return "#eab308"; // yellow
    return "#ef4444"; // red
  };

  const getConfidenceColor = (conf: number) => {
    if (conf >= 0.8) return "#22c55e";
    if (conf >= 0.5) return "#eab308";
    return "#ef4444";
  };

  const pieData = [
    { name: "Authentic", value: probability * 100 },
    { name: "Remaining", value: (1 - probability) * 100 },
  ];

  const probColor = getProbabilityColor(probability);
  const confColor = getConfidenceColor(confidence);

  return (
    <Card className="border-slate-800 bg-slate-900/50">
      <CardHeader>
        <CardTitle className="text-lg">AI Analysis Results</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-center">
          <div className="relative w-48 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  startAngle={90}
                  endAngle={-270}
                  dataKey="value"
                >
                  <Cell fill={probColor} />
                  <Cell fill="#334155" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-3xl font-bold" style={{ color: probColor }}>
                  {(probability * 100).toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400 mt-1">Authenticity</div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Authenticity Probability</span>
            <Badge variant={riskLevel === "low" ? "success" : riskLevel === "medium" ? "warning" : "danger"}>
              {riskLevel.toUpperCase()} RISK
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Confidence Score</span>
              <span className={`font-semibold ${confColor === "#22c55e" ? "text-green-400" : confColor === "#eab308" ? "text-yellow-400" : "text-red-400"}`}>
                {(confidence * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${confidence * 100}%`,
                  backgroundColor: confColor,
                }}
              />
            </div>
          </div>

          {explanation && (
            <div className="mt-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
              <p className="text-sm text-slate-300">{explanation}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

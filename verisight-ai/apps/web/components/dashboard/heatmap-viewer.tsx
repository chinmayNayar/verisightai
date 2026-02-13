"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface HeatmapViewerProps {
  frameScores: number[];
}

export function HeatmapViewer({ frameScores }: HeatmapViewerProps) {
  if (!frameScores || frameScores.length === 0) {
    return (
      <Card className="border-slate-800 bg-slate-900/50">
        <CardHeader>
          <CardTitle className="text-lg">Frame-Level Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-400">No frame data available</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = frameScores.map((score, index) => ({
    frame: index + 1,
    score: score * 100,
    authenticity: score >= 0.5 ? "Authentic" : "Suspicious",
  }));

  const avgScore = frameScores.reduce((a, b) => a + b, 0) / frameScores.length;

  return (
    <Card className="border-slate-800 bg-slate-900/50">
      <CardHeader>
        <CardTitle className="text-lg">Frame-Level Analysis</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="frame"
                stroke="#94a3b8"
                label={{ value: "Frame Number", position: "insideBottom", offset: -5 }}
              />
              <YAxis
                stroke="#94a3b8"
                domain={[0, 100]}
                label={{ value: "Authenticity Score (%)", angle: -90, position: "insideLeft" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "6px",
                  color: "#f1f5f9",
                }}
                formatter={(value: number) => [`${value.toFixed(1)}%`, "Score"]}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 3, fill: "#3b82f6" }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey={() => 50}
                stroke="#ef4444"
                strokeDasharray="5 5"
                strokeWidth={1}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div>
            <span className="text-slate-400">Average Score: </span>
            <span className={`font-semibold ${avgScore >= 0.7 ? "text-green-400" : avgScore >= 0.4 ? "text-yellow-400" : "text-red-400"}`}>
              {(avgScore * 100).toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400">Total Frames: </span>
            <span className="text-slate-300">{frameScores.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-2 rounded bg-green-500/10 border border-green-500/20">
            <div className="text-green-400 font-semibold">
              {frameScores.filter((s) => s >= 0.7).length}
            </div>
            <div className="text-slate-400">High Confidence</div>
          </div>
          <div className="p-2 rounded bg-yellow-500/10 border border-yellow-500/20">
            <div className="text-yellow-400 font-semibold">
              {frameScores.filter((s) => s >= 0.4 && s < 0.7).length}
            </div>
            <div className="text-slate-400">Medium</div>
          </div>
          <div className="p-2 rounded bg-red-500/10 border border-red-500/20">
            <div className="text-red-400 font-semibold">
              {frameScores.filter((s) => s < 0.4).length}
            </div>
            <div className="text-slate-400">Suspicious</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

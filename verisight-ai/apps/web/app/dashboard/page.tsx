"use client";

import { useState, useEffect } from "react";
import { UploadSection } from "@/components/dashboard/upload-section";
import { ProbabilityMeter } from "@/components/dashboard/probability-meter";
import { StatusIndicator } from "@/components/dashboard/status-indicator";
import { HeatmapViewer } from "@/components/dashboard/heatmap-viewer";
import { ScanHistory } from "@/components/dashboard/scan-history";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { videoApi, apiKeysApi, type ApiKey } from "@/lib/api";
import { type ScanResult } from "@/lib/types";

export default function DashboardPage() {
  const [currentScan, setCurrentScan] = useState<ScanResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);

  useEffect(() => {
    apiKeysApi.list().then(setApiKeys).catch(() => {});
  }, []);

  const handleUploadComplete = async (videoId: string, s3Url: string) => {
    setCurrentVideoId(videoId);
    setProcessing(true);

    const keyToUse = apiKeys[0];
    if (!keyToUse) {
      setProcessing(false);
      alert("Create an API key first (Dashboard → API Keys) to run scans. Your video was uploaded.");
      return;
    }

    try {
      const result = await videoApi.processWithKey(videoId, s3Url, keyToUse.key);
      setCurrentScan({
        video_id: videoId,
        ai_probability: result.ai_probability,
        confidence: result.confidence,
        explanation: result.explanation,
        frame_scores: result.frame_scores ?? [],
        frame_score_avg: result.frame_score_avg,
        audio_score: result.audio_score,
        status: "completed",
      });
    } catch (error) {
      console.error("Processing failed:", error);
      setProcessing(false);
      alert("Failed to start processing. Check your API key and try again.");
      return;
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!currentVideoId) return;

    try {
      const blob = await videoApi.downloadReport(currentVideoId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${currentVideoId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Failed to download report:", error);
      alert("Failed to download report");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-slate-400">Upload and analyze videos for authenticity detection</p>
      </div>

      {apiKeys.length === 0 && (
        <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4 text-amber-200 text-sm">
          <strong>No API key yet.</strong> Create one in{" "}
          <Link href="/dashboard/api-keys" className="underline font-medium">API Keys</Link> to run video scans.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <UploadSection onUploadComplete={handleUploadComplete} />

          {processing && (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-slate-900/50 border border-slate-800">
              <StatusIndicator status="processing" />
              <span className="text-sm text-slate-300">Processing video analysis...</span>
            </div>
          )}

          {currentScan && (
            <>
              <ProbabilityMeter
                probability={currentScan.ai_probability}
                confidence={currentScan.confidence}
                explanation={currentScan.explanation}
              />

              {currentScan.frame_scores && currentScan.frame_scores.length > 0 && (
                <HeatmapViewer frameScores={currentScan.frame_scores} />
              )}

              {currentScan.status === "completed" && (
                <div className="flex justify-end">
                  <Button onClick={handleDownloadReport}>
                    <Download className="h-4 w-4 mr-2" />
                    Download Forensic Report
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div>
          <ScanHistory />
        </div>
      </div>
    </div>
  );
}

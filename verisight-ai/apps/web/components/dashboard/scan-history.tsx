"use client";

import { useState, useEffect } from "react";
import { Download, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusIndicator } from "./status-indicator";
import { Badge } from "@/components/ui/badge";
import { videoApi, type VideoScan } from "@/lib/api";
import { getRiskLevel } from "@/lib/types";

export function ScanHistory() {
  const [scans, setScans] = useState<VideoScan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    try {
      const data = await videoApi.getScans();
      setScans(data.scans || []);
    } catch (error) {
      console.error("Failed to load scans:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async (videoId: string) => {
    try {
      const blob = await videoApi.downloadReport(videoId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${videoId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Failed to download report:", error);
      alert("Failed to download report");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <Card className="border-slate-800 bg-slate-900/50">
        <CardContent className="p-6">
          <p className="text-sm text-slate-400">Loading scan history...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-800 bg-slate-900/50">
      <CardHeader>
        <CardTitle className="text-lg">Scan History</CardTitle>
      </CardHeader>
      <CardContent>
        {scans.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No scans yet</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-slate-800">
                <TableHead className="text-slate-400">Video ID</TableHead>
                <TableHead className="text-slate-400">Status</TableHead>
                <TableHead className="text-slate-400">Risk Level</TableHead>
                <TableHead className="text-slate-400">Confidence</TableHead>
                <TableHead className="text-slate-400">Date</TableHead>
                <TableHead className="text-slate-400">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scans.map((scan) => {
                const riskLevel = scan.ai_probability
                  ? getRiskLevel(scan.ai_probability)
                  : null;

                return (
                  <TableRow key={scan.id} className="border-slate-800">
                    <TableCell className="font-mono text-sm text-slate-300">
                      {scan.video_id.slice(0, 8)}...
                    </TableCell>
                    <TableCell>
                      <StatusIndicator status={scan.status} />
                    </TableCell>
                    <TableCell>
                      {riskLevel ? (
                        <Badge
                          variant={
                            riskLevel === "low"
                              ? "success"
                              : riskLevel === "medium"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {riskLevel.toUpperCase()}
                        </Badge>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {scan.confidence ? `${(scan.confidence * 100).toFixed(1)}%` : "-"}
                    </TableCell>
                    <TableCell className="text-slate-400 text-sm">
                      {formatDate(scan.created_at)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {scan.status === "completed" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDownloadReport(scan.video_id)}
                              className="h-8 w-8"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

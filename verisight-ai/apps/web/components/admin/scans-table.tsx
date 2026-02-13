"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { adminApi, type AdminScan } from "@/lib/api";
import { getRiskLevel } from "@/lib/types";

export function ScansTable() {
  const [scans, setScans] = useState<AdminScan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await adminApi.getScans();
        setScans(data);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load scans", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const formatDate = (value: string) => new Date(value).toLocaleString();

  return (
    <Card className="border-slate-800 bg-slate-900/60">
      <CardHeader>
        <CardTitle className="text-lg">Recent Scans</CardTitle>
        <CardDescription className="text-slate-400">
          All scans across the platform.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-slate-400">Loading scans...</p>
        ) : scans.length === 0 ? (
          <p className="text-sm text-slate-400">No scans found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-slate-800">
                <TableHead className="text-slate-400">Video</TableHead>
                <TableHead className="text-slate-400">User</TableHead>
                <TableHead className="text-slate-400">Status</TableHead>
                <TableHead className="text-slate-400">Risk</TableHead>
                <TableHead className="text-slate-400">Confidence</TableHead>
                <TableHead className="text-slate-400">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scans.map((scan) => {
                const risk = scan.ai_probability != null ? getRiskLevel(scan.ai_probability) : null;
                return (
                  <TableRow key={scan.id} className="border-slate-800">
                    <TableCell className="font-mono text-xs text-slate-300">
                      {scan.video_id.slice(0, 10)}...
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-400">
                      {scan.user_id.slice(0, 8)}...
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          scan.status === "completed"
                            ? "success"
                            : scan.status === "failed"
                            ? "danger"
                            : "secondary"
                        }
                      >
                        {scan.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {risk ? (
                        <Badge
                          variant={
                            risk === "low" ? "success" : risk === "medium" ? "warning" : "destructive"
                          }
                        >
                          {risk.toUpperCase()}
                        </Badge>
                      ) : (
                        <span className="text-slate-500 text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-slate-300">
                      {scan.confidence != null ? `${(scan.confidence * 100).toFixed(1)}%` : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-slate-400">
                      {formatDate(scan.created_at)}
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


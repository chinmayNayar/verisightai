"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Server, Database, Activity } from "lucide-react";

import { adminApi, type SystemHealth } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function SystemHealthCard() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await adminApi.getSystemHealth();
        setHealth(data);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load system health", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const statusVariant = (status: SystemHealth["status"]) => {
    if (status === "healthy") return "success" as const;
    if (status === "degraded") return "warning" as const;
    return "danger" as const;
  };

  const statusIcon = (status: SystemHealth["status"]) => {
    if (status === "healthy") return <CheckCircle2 className="h-4 w-4 text-green-400" />;
    if (status === "degraded") return <AlertTriangle className="h-4 w-4 text-yellow-400" />;
    return <AlertTriangle className="h-4 w-4 text-red-400" />;
  };

  return (
    <Card className="border-slate-800 bg-slate-900/60">
      <CardHeader>
        <CardTitle className="text-lg">System Health</CardTitle>
        <CardDescription className="text-slate-400">
          Monitor the health of core services.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <p className="text-sm text-slate-400">Checking system health...</p>
        ) : !health ? (
          <p className="text-sm text-slate-400">Unable to load system health.</p>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-4 py-3 border border-slate-800">
              <div className="flex items-center gap-2">
                {statusIcon(health.status)}
                <span className="text-sm text-slate-200 font-medium">Overall Status</span>
              </div>
              <Badge variant={statusVariant(health.status)} className="uppercase tracking-wide">
                {health.status}
              </Badge>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="flex items-center gap-3 rounded-lg bg-slate-900/60 px-3 py-2 border border-slate-800">
                <Database className="h-4 w-4 text-slate-400" />
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400">Database</p>
                  <p className="text-sm text-slate-200">
                    {health.db_connected ? "Connected" : "Disconnected"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-slate-900/60 px-3 py-2 border border-slate-800">
                <Server className="h-4 w-4 text-slate-400" />
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400">Redis / Queue</p>
                  <p className="text-sm text-slate-200">
                    {health.redis_connected ? "Connected" : "Disconnected"} ·{" "}
                    {health.queue_backlog} pending
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-slate-900/60 px-3 py-2 border border-slate-800">
                <Activity className="h-4 w-4 text-slate-400" />
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400">Last Check</p>
                  <p className="text-sm text-slate-200">
                    {new Date(health.last_check).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Services</p>
              <div className="grid gap-2 md:grid-cols-2">
                {health.services.map((service) => (
                  <div
                    key={service.name}
                    className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2 border border-slate-800"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm text-slate-200">{service.name}</p>
                      {service.latency_ms != null && (
                        <p className="text-xs text-slate-400">
                          Latency {service.latency_ms.toFixed(0)} ms
                        </p>
                      )}
                    </div>
                    <Badge variant={statusVariant(service.status)} className="uppercase text-[10px]">
                      {service.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}


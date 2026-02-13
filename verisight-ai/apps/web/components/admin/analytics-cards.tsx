"use client";

import { useEffect, useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { DollarSign, Activity, Users, BarChart3 } from "lucide-react";

import { adminApi, type AdminUsageMetrics, type AdminRevenueMetrics } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function AnalyticsCards() {
  const [usage, setUsage] = useState<AdminUsageMetrics | null>(null);
  const [revenue, setRevenue] = useState<AdminRevenueMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [usageData, revenueData] = await Promise.all([
          adminApi.getUsageMetrics(),
          adminApi.getRevenueMetrics()
        ]);
        setUsage(usageData);
        setRevenue(revenueData);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load analytics", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const sparklineData =
    usage?.top_countries?.map((c, index) => ({ index: index + 1, value: c.count })) ??
    Array.from({ length: 7 }).map((_, i) => ({ index: i + 1, value: 0 }));

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="border-slate-800 bg-slate-900/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-300">Total Users</CardTitle>
          <Users className="h-4 w-4 text-slate-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-50">
            {loading ? "—" : usage?.total_users ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1">Across all plans</p>
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-300">Total Scans</CardTitle>
          <Activity className="h-4 w-4 text-slate-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-50">
            {loading ? "—" : usage?.total_scans ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {loading ? "" : `${usage?.scans_last_24h ?? 0} in the last 24h`}
          </p>
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-300">MRR</CardTitle>
          <DollarSign className="h-4 w-4 text-slate-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-50">
            {loading ? "—" : `$${(revenue?.mrr ?? 0).toLocaleString()}`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {loading ? "" : `${revenue?.active_subscriptions ?? 0} active subscriptions`}
          </p>
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-300">Churn</CardTitle>
          <BarChart3 className="h-4 w-4 text-slate-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-50">
            {loading ? "—" : `${((revenue?.churn_rate ?? 0) * 100).toFixed(1)}%`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {loading ? "" : `ARPU $${(revenue?.arpu ?? 0).toFixed(2)}`}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}


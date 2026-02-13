import { AnalyticsCards } from "@/components/admin/analytics-cards";
import { UsersTable } from "@/components/admin/users-table";
import { ScansTable } from "@/components/admin/scans-table";
import { SystemHealthCard } from "@/components/admin/system-health";

export default function AdminHomePage() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-white mb-1">Overview</h2>
        <p className="text-sm text-slate-400">
          High-level metrics, usage analytics, and system health.
        </p>
      </div>

      <AnalyticsCards />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <UsersTable />
          <ScansTable />
        </div>
        <div className="lg:col-span-1">
          <SystemHealthCard />
        </div>
      </div>
    </div>
  );
}


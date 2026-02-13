import { ScanHistory } from "@/components/dashboard/scan-history";

export default function HistoryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Scan History</h1>
        <p className="text-slate-400">View all your video authenticity scans</p>
      </div>
      <ScanHistory />
    </div>
  );
}

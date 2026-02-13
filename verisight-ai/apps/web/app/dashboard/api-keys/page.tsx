import { ApiKeys } from "@/components/dashboard/api-keys";

export default function ApiKeysPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">API Keys</h1>
        <p className="text-slate-400">Manage your API keys for programmatic access</p>
      </div>
      <ApiKeys />
    </div>
  );
}

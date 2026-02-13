import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
        <p className="text-slate-400">Manage your account and preferences</p>
      </div>

      <div className="grid gap-6">
        <Card className="border-slate-800 bg-slate-900/50">
          <CardHeader>
            <CardTitle>Account Settings</CardTitle>
            <CardDescription className="text-slate-400">
              Manage your account information and preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-400">Settings coming soon...</p>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/50">
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription className="text-slate-400">
              Configure how you receive notifications
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-400">Notification settings coming soon...</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

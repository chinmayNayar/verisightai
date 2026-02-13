import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // auth() is async in the current Clerk version
  const { userId } = await auth();

  if (!userId) {
    redirect("/dashboard");
  }

  const user = await currentUser();
  const role = (user?.publicMetadata?.role as string | undefined) ?? "user";

  if (role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-white">Admin Panel</h1>
            <p className="text-xs text-slate-400">Manage users, scans, and system health</p>
          </div>
          <div className="text-xs text-slate-400">
            Signed in as <span className="font-mono text-slate-200">{user?.emailAddresses[0]?.emailAddress}</span>
          </div>
        </div>
      </div>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}


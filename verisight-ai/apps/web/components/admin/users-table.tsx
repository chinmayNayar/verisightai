"use client";

import { useEffect, useState } from "react";
import { ShieldBan, ShieldCheck } from "lucide-react";

import { adminApi, type AdminUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function UsersTable() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await adminApi.getUsers();
        setUsers(data);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load users", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const toggleBlock = async (user: AdminUser) => {
    try {
      if (user.blocked) {
        await adminApi.unblockUser(user.id);
      } else {
        await adminApi.blockUser(user.id);
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, blocked: !u.blocked } : u)));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to update user block state", error);
      alert("Failed to update user status");
    }
  };

  const formatDate = (value?: string) => {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  };

  return (
    <Card className="border-slate-800 bg-slate-900/60">
      <CardHeader>
        <CardTitle className="text-lg">Users</CardTitle>
        <CardDescription className="text-slate-400">
          View all users and block abusive accounts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-slate-400">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-slate-400">No users found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-slate-800">
                <TableHead className="text-slate-400">User</TableHead>
                <TableHead className="text-slate-400">Role</TableHead>
                <TableHead className="text-slate-400">Status</TableHead>
                <TableHead className="text-slate-400">Scans</TableHead>
                <TableHead className="text-slate-400">Last Login</TableHead>
                <TableHead className="text-slate-400">Created</TableHead>
                <TableHead className="text-slate-400 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} className="border-slate-800">
                  <TableCell>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-100">{user.name || "Unknown"}</p>
                      <p className="text-xs text-slate-400">{user.email}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={user.role === "admin" ? "warning" : "secondary"}
                      className="uppercase tracking-wide"
                    >
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.blocked ? (
                      <Badge variant="danger" className="flex items-center gap-1">
                        <ShieldBan className="h-3 w-3" />
                        Blocked
                      </Badge>
                    ) : (
                      <Badge variant="success" className="flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" />
                        Active
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-slate-200">
                    {user.scans_count ?? 0}
                  </TableCell>
                  <TableCell className="text-xs text-slate-400">
                    {formatDate(user.last_login_at)}
                  </TableCell>
                  <TableCell className="text-xs text-slate-400">
                    {formatDate(user.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant={user.blocked ? "outline" : "destructive"}
                      onClick={() => toggleBlock(user)}
                    >
                      {user.blocked ? "Unblock" : "Block"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}


import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const ADMIN_SECRET = process.env.ADMIN_API_SECRET;

function headers(): HeadersInit {
  const h: Record<string, string> = { Accept: "application/json" };
  if (ADMIN_SECRET) h["X-Admin-Secret"] = ADMIN_SECRET;
  return h;
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!ADMIN_SECRET) {
    return NextResponse.json({ detail: "Admin secret not configured" }, { status: 500 });
  }
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (Number.isNaN(numId)) {
    return NextResponse.json({ detail: "Invalid key id" }, { status: 400 });
  }
  try {
    const res = await fetch(`${API_URL}/api-keys/${numId}`, {
      method: "DELETE",
      headers: headers(),
      credentials: "include",
    });
    if (res.status === 204 || res.ok) return new NextResponse(null, { status: 204 });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    console.error("API key delete error:", e);
    return NextResponse.json({ detail: "Failed to delete API key" }, { status: 502 });
  }
}

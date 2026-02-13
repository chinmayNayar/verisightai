import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const ADMIN_SECRET = process.env.ADMIN_API_SECRET;

function headers(): HeadersInit {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (ADMIN_SECRET) h["X-Admin-Secret"] = ADMIN_SECRET;
  return h;
}

export async function GET() {
  if (!ADMIN_SECRET) {
    return NextResponse.json({ detail: "Admin secret not configured" }, { status: 500 });
  }
  try {
    const res = await fetch(`${API_URL}/api-keys`, { headers: headers(), credentials: "include" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return NextResponse.json(data, { status: res.status });
    return NextResponse.json(data);
  } catch (e) {
    console.error("API keys list error:", e);
    return NextResponse.json({ detail: "Failed to fetch API keys" }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  if (!ADMIN_SECRET) {
    return NextResponse.json({ detail: "Admin secret not configured" }, { status: 500 });
  }
  try {
    const body = await req.json();
    const res = await fetch(`${API_URL}/api-keys`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
      credentials: "include",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return NextResponse.json(data, { status: res.status });
    return NextResponse.json(data);
  } catch (e) {
    console.error("API key create error:", e);
    return NextResponse.json({ detail: "Failed to create API key" }, { status: 502 });
  }
}

import { NextResponse } from "next/server";

const BACKEND_URL = "http://localhost:8000";

/* ---------------- GET: list documents ---------------- */
export async function GET() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/documents`, {
      cache: "no-store",
    });

    const data = await res.json();
    return NextResponse.json(data);
  } catch  {
    return NextResponse.json(
      { error: "Failed to fetch documents" },
      { status: 500 }
    );
  }
}

/* ---------------- POST: upload document ---------------- */
export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const res = await fetch(`${BACKEND_URL}/api/documents`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Failed to upload document" },
      { status: 500 }
    );
  }
}

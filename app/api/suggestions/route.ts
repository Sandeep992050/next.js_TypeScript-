import { NextRequest, NextResponse } from "next/server";


export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json([]);

  try {
    // Google Suggest endpoint — returns YouTube suggestions when ds=yt
    const url =
      `https://suggestqueries.google.com/complete/search` +
      `?client=firefox&ds=yt&q=${encodeURIComponent(q)}`;

    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
      next: { revalidate: 30 },
    });

    const data = await res.json();
    // Response: ["query", ["suggestion1", "suggestion2", ...], ...]
    const suggestions: string[] = (data[1] ?? []).slice(0, 9);
    return NextResponse.json(suggestions);
  } catch {
    return NextResponse.json([]);
  }
}

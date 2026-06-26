import { NextResponse } from 'next/server';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() ?? '';

  if (q.length < 2) return NextResponse.json([]);

  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`,
    { cache: 'no-store' }
  );

  if (!res.ok) return NextResponse.json([]);

  const data = await res.json();

  return NextResponse.json(
    (data.results ?? []).map(r => ({
      name:    r.name,
      country: r.country  ?? '',
      region:  r.admin1   ?? '',
    }))
  );
}

export interface YTResult {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
  publishedAt: string;
  description: string;
  views?: string;
  dur?: string;
}

const KEY = process.env.NEXT_PUBLIC_YT_API_KEY!;

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x2F;/g, "/");
}

function formatViews(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function parseDuration(iso: string): string {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return "";
  const h = Number(m[1] ?? 0);
  const min = Number(m[2] ?? 0);
  const s = Number(m[3] ?? 0);
  if (h > 0) return `${h}:${String(min).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${min}:${String(s).padStart(2, "0")}`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  const mo = Math.floor(d / 30);
  const y = Math.floor(d / 365);
  if (y >= 1) return `${y} year${y > 1 ? "s" : ""} ago`;
  if (mo >= 1) return `${mo} month${mo > 1 ? "s" : ""} ago`;
  if (d >= 1) return `${d} day${d > 1 ? "s" : ""} ago`;
  return "Today";
}

export async function searchYouTube(query: string): Promise<YTResult[]> {
  const searchUrl =
    `https://www.googleapis.com/youtube/v3/search` +
    `?part=snippet&type=video&maxResults=20` +
    `&q=${encodeURIComponent(query)}&key=${KEY}`;

  const res = await fetch(searchUrl);
  const json = await res.json();

  if (json.error) throw new Error(json.error.message ?? "YouTube search failed");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: YTResult[] = (json.items ?? [])
    .filter((item: any) => item.id?.videoId)   // drop channels/playlists (no videoId)
    .map((item: any) => ({
      videoId: item.id.videoId as string,
      title: decodeEntities(item.snippet.title),
      channel: item.snippet.channelTitle,
      thumbnail:
        item.snippet.thumbnails.high?.url ??
        item.snippet.thumbnails.medium?.url ??
        `https://img.youtube.com/vi/${item.id.videoId}/hqdefault.jpg`,
      publishedAt: item.snippet.publishedAt,
      description: decodeEntities(item.snippet.description),
    }));

  // Fetch view counts + durations in a second call
  const ids = items.map((i) => i.videoId).join(",");
  try {
    const statsRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos` +
        `?part=statistics,contentDetails&id=${ids}&key=${KEY}`
    );
    const statsJson = await statsRes.json();
    const statsMap = new Map<string, { views: string; dur: string }>();
    for (const item of statsJson.items ?? []) {
      statsMap.set(item.id, {
        views: formatViews(Number(item.statistics?.viewCount ?? 0)),
        dur: parseDuration(item.contentDetails?.duration ?? ""),
      });
    }
    return items.map((it) => ({ ...it, ...statsMap.get(it.videoId) }));
  } catch {
    return items;
  }
}

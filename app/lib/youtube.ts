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

interface YTSearchItem {
  id?: { videoId?: string };
  snippet: {
    title: string;
    channelTitle: string;
    description: string;
    publishedAt: string;
    thumbnails: { high?: { url: string }; medium?: { url: string } };
  };
}

interface YTSearchResponse {
  error?: { message?: string };
  items?: YTSearchItem[];
}

interface YTVideoStatsItem {
  id: string;
  statistics?: { viewCount?: string };
  contentDetails?: { duration?: string };
}

interface YTVideosResponse {
  items?: YTVideoStatsItem[];
}

export type YTSortOrder = "relevance" | "date" | "viewCount" | "rating";
export type YTUploadDate = "any" | "hour" | "today" | "week" | "month" | "year";
export type YTDurationFilter = "any" | "short" | "medium" | "long";

export interface YTSearchFilters {
  order?: YTSortOrder;
  uploadDate?: YTUploadDate;
  duration?: YTDurationFilter;
}

const UPLOAD_DATE_MS: Record<Exclude<YTUploadDate, "any">, number> = {
  hour: 3_600_000,
  today: 86_400_000,
  week: 7 * 86_400_000,
  month: 30 * 86_400_000,
  year: 365 * 86_400_000,
};

export async function searchYouTube(query: string, filters: YTSearchFilters = {}): Promise<YTResult[]> {
  const { order = "relevance", uploadDate = "any", duration = "any" } = filters;

  let searchUrl =
    `https://www.googleapis.com/youtube/v3/search` +
    `?part=snippet&type=video&maxResults=20` +
    `&q=${encodeURIComponent(query)}&key=${KEY}` +
    `&order=${order}`;

  if (duration !== "any") searchUrl += `&videoDuration=${duration}`;
  if (uploadDate !== "any") {
    const publishedAfter = new Date(Date.now() - UPLOAD_DATE_MS[uploadDate]).toISOString();
    searchUrl += `&publishedAfter=${publishedAfter}`;
  }

  const res = await fetch(searchUrl);
  const json: YTSearchResponse = await res.json();

  if (json.error) throw new Error(json.error.message ?? "YouTube search failed");

  const items: YTResult[] = (json.items ?? [])
    .filter((item): item is YTSearchItem & { id: { videoId: string } } => !!item.id?.videoId)
    .map((item) => ({
      videoId: item.id.videoId,
      title: decodeEntities(item.snippet.title),
      channel: item.snippet.channelTitle,
      thumbnail:
        item.snippet.thumbnails.high?.url ??
        item.snippet.thumbnails.medium?.url ??
        `https://img.youtube.com/vi/${item.id.videoId}/hqdefault.jpg`,
      publishedAt: item.snippet.publishedAt,
      description: decodeEntities(item.snippet.description),
    }));

  const ids = items.map((i) => i.videoId).join(",");
  try {
    const statsRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos` +
        `?part=statistics,contentDetails&id=${ids}&key=${KEY}`
    );
    const statsJson: YTVideosResponse = await statsRes.json();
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

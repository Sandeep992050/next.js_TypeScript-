"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { VIDEOS } from "../../data";
import { Play, Verified, ThumbsUp, ThumbsDown, Share, ArrowLeft, Bell, Search, Plus, Bookmark } from "../../icons";

declare global {
  interface Window {
    YT: {
      Player: new (
        el: HTMLElement,
        opts: {
          videoId: string;
          width?: string;
          height?: string;
          playerVars?: Record<string, unknown>;
          events?: {
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => { destroy: () => void };
      PlayerState: { ENDED: 0 };
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

export default function WatchPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const video = VIDEOS.find((v) => v.id === Number(id));
  const related = VIDEOS.filter((v) => v.id !== Number(id)).slice(0, 16);
  const nextVideo = related[0];

  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [saved, setSaved] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const autoplayRef = useRef(true);
  const playerRef = useRef<{ destroy: () => void } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const store = localStorage.getItem("wl");
    const list: number[] = store ? JSON.parse(store) : [];
    setSaved(list.includes(Number(id)));
  }, [id]);

  const cancelCountdown = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setCountdown(null);
  }, []);

  const startCountdown = useCallback((nextId: number) => {
    let n = 5;
    setCountdown(n);
    timerRef.current = setInterval(() => {
      n--;
      if (n <= 0) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        setCountdown(null);
        router.push(`/watch/${nextId}`);
      } else {
        setCountdown(n);
      }
    }, 1000);
  }, [router]);

  useEffect(() => {
    if (!video || !containerRef.current) return;

    const container = containerRef.current;
    const nextId = nextVideo?.id;

    const initPlayer = () => {
      playerRef.current?.destroy();
      const el = document.createElement("div");
      container.innerHTML = "";
      container.appendChild(el);
      playerRef.current = new window.YT.Player(el, {
        videoId: video.ytId,
        width: "100%",
        height: "100%",
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1, origin: window.location.origin },
        events: {
          onStateChange: (e) => {
            if (e.data === 0 && autoplayRef.current && nextId != null) {
              startCountdown(nextId);
            }
          },
          onError: () => {
            playerRef.current?.destroy();
            playerRef.current = null;
            if (container) {
              const iframe = document.createElement("iframe");
              iframe.src = `https://www.youtube-nocookie.com/embed/${video.ytId}?autoplay=1&rel=0&modestbranding=1`;
              iframe.style.cssText = "width:100%;height:100%;border:none";
              iframe.allowFullscreen = true;
              iframe.allow = "autoplay; encrypted-media";
              container.innerHTML = "";
              container.appendChild(iframe);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      window.onYouTubeIframeAPIReady = initPlayer;
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
    }

    return () => {
      cancelCountdown();
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [video?.id]);

  const toggleSave = () => {
    const store = localStorage.getItem("wl");
    const list: number[] = store ? JSON.parse(store) : [];
    const numId = Number(id);
    const next = saved ? list.filter((x) => x !== numId) : [...list, numId];
    localStorage.setItem("wl", JSON.stringify(next));
    setSaved(!saved);
  };

  if (!video) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: "var(--muted)" }}>
        <h2 style={{ color: "var(--text)", marginBottom: 12 }}>Video not found</h2>
        <Link href="/" style={{ color: "var(--accent)" }}>← Back to home</Link>
      </div>
    );
  }

  return (
    <>
      <nav className="nav">
        <Link className="brand" href="/"><span className="logo"><Play /></span>Play<b>verse</b></Link>
        <label className="search">
          <Search />
          <input type="text" placeholder="Search videos, channels…" autoComplete="off" />
        </label>
        <div className="nav-actions">
          <button className="btn-create"><Plus /><span>Create</span></button>
          <button className="icon-btn" aria-label="Notifications"><Bell /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="avatar"><img src="https://picsum.photos/seed/meprofile/80/80" alt="You" /></span>
        </div>
      </nav>

      <div className="watch-back">
        <Link href="/" className="back-btn"><ArrowLeft /> Back</Link>
        <span className={`lang-badge ${video.lang}`}>
          {video.lang === "hi" ? "हिंदी" : "English"}
        </span>
      </div>

      <div className="watch-layout">
        {/* ── MAIN ── */}
        <main className="watch-main">
          <div className="player-wrap">
            <div ref={containerRef} className="yt-container" />

            {/* COUNTDOWN OVERLAY */}
            {countdown !== null && nextVideo && (
              <div className="countdown-overlay">
                <div className="cnt-label">Up Next in <span>{countdown}s</span></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={nextVideo.thumb} alt="" className="cnt-thumb" />
                <div className="cnt-title">{nextVideo.title}</div>
                <div className="cnt-ch">{nextVideo.channel}</div>
                <div className="cnt-btns">
                  <Link
                    href={`/watch/${nextVideo.id}`}
                    className="cnt-play"
                    onClick={cancelCountdown}
                  >
                    <Play /> Play Now
                  </Link>
                  <button className="cnt-cancel" onClick={cancelCountdown}>Cancel</button>
                </div>
              </div>
            )}
          </div>

          <h1 className="watch-title">{video.title}</h1>

          <div className="watch-info-row">
            <div className="watch-channel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={video.avatar} alt="" className="watch-av" />
              <div className="watch-ch-text">
                <span className="watch-ch-name">{video.channel}{video.verified && <Verified />}</span>
                <span className="watch-subs">1.2M subscribers</span>
              </div>
              <button className={`sub-btn${subscribed ? " subbed" : ""}`} onClick={() => setSubscribed((s) => !s)}>
                {subscribed ? <><Bell /> Subscribed</> : "Subscribe"}
              </button>
            </div>

            <div className="watch-actions">
              <button className={`action-btn${liked ? " active" : ""}`} onClick={() => { setLiked((l) => !l); setDisliked(false); }}>
                <ThumbsUp /><span>{liked ? "Liked" : "Like"}</span>
              </button>
              <button className={`action-btn${disliked ? " active" : ""}`} onClick={() => { setDisliked((d) => !d); setLiked(false); }} aria-label="Dislike">
                <ThumbsDown />
              </button>
              <button className="action-btn"><Share /><span>Share</span></button>
              <button className={`action-btn${saved ? " active" : ""}`} onClick={toggleSave}>
                <Bookmark /><span>{saved ? "Saved" : "Save"}</span>
              </button>
            </div>
          </div>

          <div className="watch-stats-box">
            <span className="wstat">{video.views} views</span>
            <span className="wdot" />
            <span className="wstat">{video.ago}</span>
            <span className="wdot" />
            <span className="wstat wcat">{video.cat}</span>
            <span className="wdot" />
            <span className={`wstat wlang ${video.lang}`}>{video.lang === "hi" ? "हिंदी" : "English"}</span>
          </div>
        </main>

        {/* ── SIDEBAR ── */}
        <aside className="watch-sidebar">
          <div className="autoplay-row">
            <div>
              <div className="ap-label">Autoplay</div>
              <div className="ap-desc">Next video plays automatically</div>
            </div>
            <button
              role="switch"
              aria-checked={autoplay}
              className={`toggle-sw${autoplay ? " on" : ""}`}
              onClick={() => {
                const next = !autoplay;
                setAutoplay(next);
                autoplayRef.current = next;
                if (!next) cancelCountdown();
              }}
            />
          </div>

          <div className="sidebar-label">Up next</div>
          {related.map((v) => (
            <Link href={`/watch/${v.id}`} key={v.id} className="rel-card">
              <div className="rel-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.thumb} alt="" loading="lazy" />
                {v.live ? <span className="live-badge sm"><span className="d" />LIVE</span> : <span className="dur sm">{v.dur}</span>}
                <div className="rel-play"><Play /></div>
              </div>
              <div className="rel-info">
                <div className="rel-title">{v.title}</div>
                <div className="rel-ch">{v.channel}{v.verified && <Verified />}</div>
                <div className="rel-stats">{v.views} · {v.ago}</div>
                <span className={`rel-lang ${v.lang}`}>{v.lang === "hi" ? "HI" : "EN"}</span>
              </div>
            </Link>
          ))}
        </aside>
      </div>
    </>
  );
}

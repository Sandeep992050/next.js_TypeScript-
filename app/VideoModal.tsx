"use client";

import { useEffect, useRef, useState } from "react";
import { ThumbsUp, ThumbsDown, Share, Bookmark, Verified, Play } from "./icons";
import { VIDEOS, Video, generateDescription } from "./data";
import { useOrientationFullscreen } from "./hooks/useOrientationFullscreen";
import FullscreenButton from "./components/FullscreenButton";
import Description from "./components/Description";

export interface ModalVideo {
  ytId: string;
  title: string;
  channel: string;
  avatar?: string;
  views?: string;
  ago?: string;
  cat?: string;
  lang?: "hi" | "en";
  verified?: boolean;
  description?: string;
}

export function toModalVideo(v: Video): ModalVideo {
  return {
    ytId: v.ytId, title: v.title, channel: v.channel,
    avatar: v.avatar, views: v.views, ago: v.ago,
    cat: v.cat, lang: v.lang, verified: v.verified,
    description: generateDescription(v),
  };
}

interface Props {
  video: ModalVideo;
  onClose: () => void;
  onSelect: (v: ModalVideo) => void;
}

export default function VideoModal({ video, onClose, onSelect }: Props) {
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const playerWrapRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, forcedLandscape, toggleFullscreen } = useOrientationFullscreen(playerWrapRef);

  const [prevYtId, setPrevYtId] = useState(video.ytId);
  if (video.ytId !== prevYtId) {
    setPrevYtId(video.ytId);
    setLiked(false);
    setDisliked(false);
    setSubscribed(false);
  }

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const related = VIDEOS.filter((v) => v.ytId !== video.ytId)
    .sort((a, b) => {
      const score = (v: Video) =>
        (v.cat === video.cat ? 2 : 0) + (v.lang === video.lang ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, 15);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close player">
          ✕
        </button>

        <div className="modal-layout">
          <div className="modal-main">
            <div
              ref={playerWrapRef}
              className={`modal-player-wrap${isFullscreen ? " player-fullscreen" : ""}${forcedLandscape ? " forced-landscape" : ""}`}
            >
              <iframe
                key={video.ytId}
                src={`https://www.youtube.com/embed/${video.ytId}?autoplay=1&rel=0&modestbranding=1&fs=0`}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                title={video.title}
              />
              <FullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
            </div>

            {/* Fallback if video is region-locked or embedding disabled */}
            <a
              href={`https://www.youtube.com/watch?v=${video.ytId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="watch-yt-link"
            >
              ▶ Watch on YouTube
            </a>

            <h2 className="modal-title">{video.title}</h2>

            <div className="modal-info-row">
              <div className="modal-channel">
                {video.avatar ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={video.avatar} alt="" className="modal-av" />
                ) : (
                  <div className="modal-av-letter">{video.channel[0]?.toUpperCase()}</div>
                )}
                <div className="modal-ch-text">
                  <span className="modal-ch-name">
                    {video.channel}
                    {video.verified && <Verified />}
                  </span>
                  <button
                    className={`sub-btn${subscribed ? " subbed" : ""}`}
                    onClick={() => setSubscribed((s) => !s)}
                  >
                    {subscribed ? "Subscribed ✓" : "Subscribe"}
                  </button>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  className={`action-btn${liked ? " active" : ""}`}
                  onClick={() => { setLiked((l) => !l); setDisliked(false); }}
                >
                  <ThumbsUp /><span>Like</span>
                </button>
                <button
                  className={`action-btn${disliked ? " active" : ""}`}
                  onClick={() => { setDisliked((d) => !d); setLiked(false); }}
                  aria-label="Dislike"
                >
                  <ThumbsDown />
                </button>
                <button className="action-btn"><Share /><span>Share</span></button>
                <button
                  className={`action-btn${saved ? " active" : ""}`}
                  onClick={() => setSaved((s) => !s)}
                >
                  <Bookmark /><span>{saved ? "Saved" : "Save"}</span>
                </button>
              </div>
            </div>

            {(video.views || video.ago || video.cat || video.lang) && (
              <div className="watch-stats-box">
                {video.views && <span className="wstat">{video.views} views</span>}
                {video.ago && (
                  <><span className="wdot" /><span className="wstat">{video.ago}</span></>
                )}
                {video.cat && (
                  <><span className="wdot" /><span className="wstat wcat">{video.cat}</span></>
                )}
                {video.lang && (
                  <><span className="wdot" />
                  <span className={`wstat wlang ${video.lang}`}>
                    {video.lang === "hi" ? "हिंदी" : "English"}
                  </span></>
                )}
              </div>
            )}

            <Description
              text={video.description || `Uploaded by ${video.channel}.`}
            />
          </div>

          <aside className="modal-sidebar">
            <div className="sidebar-label">Up next</div>
            {related.map((v) => (
              <div
                key={v.id}
                className="rel-card"
                role="button"
                tabIndex={0}
                onClick={() => onSelect(toModalVideo(v))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(toModalVideo(v));
                  }
                }}
              >
                <div className="rel-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.thumb} alt="" loading="lazy" />
                  {v.live
                    ? <span className="live-badge sm"><span className="d" />LIVE</span>
                    : <span className="dur sm">{v.dur}</span>
                  }
                  <div className="rel-play"><Play /></div>
                </div>
                <div className="rel-info">
                  <div className="rel-title">{v.title}</div>
                  <div className="rel-ch">{v.channel}{v.verified && <Verified />}</div>
                  <div className="rel-stats">{v.views} · {v.ago}</div>
                  <span className={`rel-lang ${v.lang}`}>{v.lang === "hi" ? "HI" : "EN"}</span>
                </div>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </div>
  );
}

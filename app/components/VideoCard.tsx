import { memo } from "react";
import type { Video } from "../data";
import type { ModalVideo } from "../VideoModal";
import { Play, Verified } from "../icons";

interface Props {
  video: Video;
  index: number;
  onSelect: (v: ModalVideo) => void;
}

function VideoCard({ video: v, index: i, onSelect }: Props) {
  return (
    <div
      className="card"
      role="button"
      tabIndex={0}
      style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}
      onClick={() =>
        onSelect({
          ytId: v.ytId, title: v.title, channel: v.channel,
          avatar: v.avatar, views: v.views, ago: v.ago,
          cat: v.cat, lang: v.lang, verified: v.verified,
        })
      }
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect({
            ytId: v.ytId, title: v.title, channel: v.channel,
            avatar: v.avatar, views: v.views, ago: v.ago,
            cat: v.cat, lang: v.lang, verified: v.verified,
          });
        }
      }}
    >
      <div className="thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumb} alt="" loading="lazy" />
        {v.live ? (
          <span className="live-badge"><span className="d" />LIVE</span>
        ) : (
          <span className="dur">{v.dur}</span>
        )}
        <div className="thumb-hover">
          <span className="pbtn"><Play /></span>
        </div>
      </div>
      <div className="meta">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="av" src={v.avatar} alt="" />
        <div className="info">
          <div className="vtitle">{v.title}</div>
          <div className="channel">
            {v.channel}
            {v.verified && <Verified />}
          </div>
          <div className="stats">
            {v.views} views<span className="sep">·</span>{v.ago}
          </div>
        </div>
      </div>
    </div>
  );
}

// memo prevents re-render when parent state changes (e.g. modal open/close)
export default memo(VideoCard);

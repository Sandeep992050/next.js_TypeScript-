"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FEATURED } from "../data";
import { Chevron, Play } from "../icons";
import type { ModalVideo } from "../VideoModal";

interface Props {
  onSelect: (v: ModalVideo) => void;
}

export default function FeaturedCarousel({ onSelect }: Props) {
  const railRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [activeCard, setActiveCard] = useState(0);
  const activeCardRef = useRef(0);
  const pausedRef = useRef(false);

  const updateArrows = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft < 8);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8);
    const cards = el.querySelectorAll<HTMLElement>(".feat-card");
    let closest = 0, minDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - el.offsetLeft - el.scrollLeft);
      if (dist < minDist) { minDist = dist; closest = i; }
    });
    activeCardRef.current = closest;
    setActiveCard(closest);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows]);

  const goToCard = useCallback((idx: number) => {
    const el = railRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>(".feat-card");
    const total = cards.length;
    if (!total) return;
    const target = ((idx % total) + total) % total;
    el.scrollTo({ left: cards[target].offsetLeft - el.offsetLeft, behavior: "smooth" });
    activeCardRef.current = target;
    setActiveCard(target);
  }, []);

  const scrollRail = useCallback((dir: number) => {
    goToCard(activeCardRef.current + dir);
  }, [goToCard]);

  // Auto-slide — isolated here so it only re-renders this component, not the whole page
  useEffect(() => {
    const timer = setInterval(() => {
      if (pausedRef.current) return;
      const el = railRef.current;
      if (!el) return;
      const cards = el.querySelectorAll<HTMLElement>(".feat-card");
      if (!cards.length) return;
      const next = (activeCardRef.current + 1) % cards.length;
      el.scrollTo({ left: cards[next].offsetLeft - el.offsetLeft, behavior: "smooth" });
      activeCardRef.current = next;
      setActiveCard(next);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  return (
    <section>
      <div className="sec-head">
        <div>
          <div className="eyebrow">Top picks for you</div>
          <h2>Featured right now</h2>
        </div>
        <div className="car-nav">
          <button onClick={() => scrollRail(-1)} disabled={atStart} aria-label="Previous">
            <Chevron dir="left" />
          </button>
          <button onClick={() => scrollRail(1)} disabled={atEnd} aria-label="Next">
            <Chevron dir="right" />
          </button>
        </div>
      </div>

      <div
        className="scroller"
        ref={railRef}
        onScroll={updateArrows}
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
        onTouchStart={() => { pausedRef.current = true; }}
        onTouchEnd={() => { setTimeout(() => { pausedRef.current = false; }, 1500); }}
      >
        {FEATURED.map((v) => (
          <div
            key={v.id}
            className="feat-card"
            role="button"
            tabIndex={0}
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v.thumb} alt="" loading="lazy" />
            <span className="rank-badge">
              <span className="dot" />#{v.rank} {v.live ? "Live" : "Trending"}
            </span>
            <div className="feat-body">
              <span className="feat-tag">{v.cat}</span>
              <h3 className="feat-title">{v.title}</h3>
              <div className="feat-meta">
                <span className="ch">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.avatar} alt="" />
                  {v.channel}
                </span>
                <span className="sep" />
                <span>{v.views} views</span>
                <span className="sep" />
                <span>{v.ago}</span>
              </div>
            </div>
            <span className="play-pill"><Play /> Play</span>
          </div>
        ))}
      </div>

      <div className="car-dots">
        {FEATURED.map((_, i) => (
          <button
            key={i}
            className={`car-dot${activeCard === i ? " active" : ""}`}
            onClick={() => goToCard(i)}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VIDEOS, CATS } from "./data";
import { Play, Search, Plus, Bell, ArrowLeft, Sun, Moon } from "./icons";
import type { ModalVideo } from "./VideoModal";
import {
  searchYouTube, timeAgo, YTResult,
  YTSortOrder, YTUploadDate, YTDurationFilter,
} from "./lib/youtube";
import FeaturedCarousel from "./components/FeaturedCarousel";
import VideoCard from "./components/VideoCard";

// Loaded only when a user first clicks a video — keeps initial bundle smaller
const VideoModal = dynamic(() => import("./VideoModal"), { ssr: false });

export default function Home() {
  const [activeCat, setActiveCat] = useState("All");
  const [query, setQuery] = useState("");
  const [modalVideo, setModalVideo] = useState<ModalVideo | null>(null);
  const [ytResults, setYtResults] = useState<YTResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  const [sortBy, setSortBy] = useState<YTSortOrder>("relevance");
  const [uploadDate, setUploadDate] = useState<YTUploadDate>("any");
  const [duration, setDuration] = useState<YTDurationFilter>("any");
  const lastSearchedQueryRef = useRef("");

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSugg, setActiveSugg] = useState(-1);
  const suggestTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchFormRef = useRef<HTMLFormElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    return (document.documentElement.getAttribute("data-theme") as "dark" | "light") || "dark";
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchMode(false);
    setYtResults([]);
    setYtError(null);
    setQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSugg(-1);
  }, []);

  const handleYTSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) { clearSearch(); return; }
    lastSearchedQueryRef.current = trimmed;
    searchInputRef.current?.blur();
    setShowSuggestions(false);
    setSuggestions([]);
    setActiveSugg(-1);
    setSearchMode(true);
    setSearching(true);
    setYtError(null);
    setYtResults([]);
    try {
      const results = await searchYouTube(trimmed, { order: sortBy, uploadDate, duration });
      setYtResults(results);
    } catch (err) {
      setYtError(err instanceof Error ? err.message : "Search failed. Please try again.");
    } finally {
      setSearching(false);
    }
  }, [clearSearch, sortBy, uploadDate, duration]);

  // Re-runs the last search whenever a filter changes while results are showing
  const filtersInitRef = useRef(true);
  useEffect(() => {
    if (filtersInitRef.current) { filtersInitRef.current = false; return; }
    if (searchMode && lastSearchedQueryRef.current) {
      handleYTSearch(lastSearchedQueryRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, uploadDate, duration]);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    try {
      const res = await fetch(`/api/suggestions?q=${encodeURIComponent(q)}`);
      const data: string[] = await res.json();
      setSuggestions(data);
      setShowSuggestions(data.length > 0);
      setActiveSugg(-1);
    } catch {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, []);

  const pickSuggestion = useCallback((s: string) => {
    setQuery(s);
    setShowSuggestions(false);
    setSuggestions([]);
    setActiveSugg(-1);
    handleYTSearch(s);
  }, [handleYTSearch]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchFormRef.current && !searchFormRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setActiveSugg(-1);
    if (!val.trim()) { clearSearch(); setSuggestions([]); setShowSuggestions(false); return; }
    if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
    suggestTimerRef.current = setTimeout(() => fetchSuggestions(val), 220);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === "Enter") { e.preventDefault(); handleYTSearch(query); }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveSugg((n) => Math.min(n + 1, suggestions.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveSugg((n) => Math.max(n - 1, -1));
        break;
      case "Enter":
        e.preventDefault();
        if (activeSugg >= 0) { pickSuggestion(suggestions[activeSugg]); }
        else { setShowSuggestions(false); handleYTSearch(query); }
        break;
      case "Escape":
        setShowSuggestions(false);
        setActiveSugg(-1);
        break;
    }
  };

  // Recalculates only when query or activeCat changes — not on every render
  const { list, gridTitle } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = VIDEOS.filter((v) => {
      const catOk =
        activeCat === "All" ? true
        : activeCat === "Trending" ? v.top
        : activeCat === "Hindi" ? v.lang === "hi"
        : activeCat === "English" ? v.lang === "en"
        : v.cat === activeCat;
      const qOk = !q || v.title.toLowerCase().includes(q) || v.channel.toLowerCase().includes(q);
      return catOk && qOk;
    });
    const title = q
      ? `Results for "${query}"`
      : activeCat === "All" ? "Recommended" : activeCat;
    return { list: filtered, gridTitle: title };
  }, [query, activeCat]);

  return (
    <>
      <nav className="nav">
        <a className="brand" href="#">
          <span className="logo"><Play /></span>
          Play<b>verse</b>
        </a>

        <form
          ref={searchFormRef}
          className="search"
          onSubmit={(e) => { e.preventDefault(); handleYTSearch(query); }}
        >
          <button type="submit" className="search-icon-btn" aria-label="Search YouTube">
            <Search />
          </button>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search YouTube…"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={clearSearch}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}

          {showSuggestions && suggestions.length > 0 && (
            <div className="suggest-dropdown" role="listbox">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  role="option"
                  aria-selected={activeSugg === i}
                  className={`suggest-item${activeSugg === i ? " active" : ""}`}
                  onMouseDown={(e) => { e.preventDefault(); pickSuggestion(s); }}
                  onMouseEnter={() => setActiveSugg(i)}
                >
                  <span className="si-icon"><Search /></span>
                  <span className="si-text">{s}</span>
                </div>
              ))}
            </div>
          )}
        </form>

        <div className="nav-actions">
          <button className="btn-create"><Plus /><span>Create</span></button>
          <button className="icon-btn" aria-label="Notifications"><Bell /></button>
          <div className="profile-wrap" ref={profileRef}>
            <button
              type="button"
              className={`avatar${profileOpen ? " open" : ""}`}
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Profile menu"
              aria-haspopup="true"
              aria-expanded={profileOpen}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://picsum.photos/seed/meprofile/80/80" alt="You" />
            </button>
            {profileOpen && (
              <div className="profile-menu" role="menu">
                <div className="profile-menu-header">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://picsum.photos/seed/meprofile/80/80" alt="" />
                  <div>
                    <div className="profile-menu-name">You</div>
                    <div className="profile-menu-email">Playverse account</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="theme-toggle-item"
                  onClick={toggleTheme}
                  role="menuitemcheckbox"
                  aria-checked={theme === "dark"}
                >
                  <span className="tti-left">
                    {theme === "dark" ? <Moon /> : <Sun />}
                    Dark Mode
                  </span>
                  <span className={`toggle-sw${theme === "dark" ? " on" : ""}`} />
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main>
        {searchMode ? (
          <section>
            <div className="search-mode-header">
              <button className="back-to-home" onClick={clearSearch}>
                <ArrowLeft /> Back
              </button>
              {!searching && !ytError && (
                <span className="search-count">
                  {ytResults.length > 0
                    ? `${ytResults.length} results for "${query}"`
                    : `No results for "${query}"`}
                </span>
              )}
            </div>

            <div className="filter-bar">
              <label className="filter-item">
                <span>Sort by</span>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as YTSortOrder)}>
                  <option value="relevance">Relevance</option>
                  <option value="date">Upload date</option>
                  <option value="viewCount">View count</option>
                  <option value="rating">Rating</option>
                </select>
              </label>
              <label className="filter-item">
                <span>Upload date</span>
                <select value={uploadDate} onChange={(e) => setUploadDate(e.target.value as YTUploadDate)}>
                  <option value="any">Any time</option>
                  <option value="hour">Last hour</option>
                  <option value="today">Today</option>
                  <option value="week">This week</option>
                  <option value="month">This month</option>
                  <option value="year">This year</option>
                </select>
              </label>
              <label className="filter-item">
                <span>Duration</span>
                <select value={duration} onChange={(e) => setDuration(e.target.value as YTDurationFilter)}>
                  <option value="any">Any length</option>
                  <option value="short">Under 4 minutes</option>
                  <option value="medium">4–20 minutes</option>
                  <option value="long">Over 20 minutes</option>
                </select>
              </label>
            </div>

            {searching && (
              <div className="search-loading">
                <div className="spinner" /> Searching YouTube…
              </div>
            )}

            {ytError && <div className="search-error">{ytError}</div>}

            {!searching && ytResults.length > 0 && (
              <div className="grid">
                {ytResults.map((r: YTResult, i: number) => (
                  <div
                    key={r.videoId ?? `yt-${i}`}
                    className="card"
                    role="button"
                    tabIndex={0}
                    style={{ animationDelay: `${Math.min(i * 35, 400)}ms` }}
                    onClick={() =>
                      setModalVideo({
                        ytId: r.videoId,
                        title: r.title,
                        channel: r.channel,
                        views: r.views,
                        ago: timeAgo(r.publishedAt),
                        description: r.description,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setModalVideo({
                          ytId: r.videoId,
                          title: r.title,
                          channel: r.channel,
                          views: r.views,
                          ago: timeAgo(r.publishedAt),
                          description: r.description,
                        });
                      }
                    }}
                  >
                    <div className="thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.thumbnail} alt="" loading="lazy" />
                      {r.dur && <span className="dur">{r.dur}</span>}
                      <div className="thumb-hover">
                        <span className="pbtn"><Play /></span>
                      </div>
                    </div>
                    <div className="meta">
                      <div className="av av-letter">{r.channel[0]?.toUpperCase()}</div>
                      <div className="info">
                        <div className="vtitle">{r.title}</div>
                        <div className="channel">{r.channel}</div>
                        <div className="stats">
                          {r.views && <>{r.views} views<span className="sep">·</span></>}
                          {timeAgo(r.publishedAt)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            <FeaturedCarousel onSelect={setModalVideo} />

            <section style={{ marginTop: 30 }}>
              <div className="chips">
                {CATS.map((c) => (
                  <button
                    key={c}
                    className={`chip${activeCat === c ? " active" : ""}`}
                    onClick={() => setActiveCat(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <div className="sec-head" style={{ marginTop: 14 }}>
                <h2>{gridTitle}</h2>
              </div>

              {list.length === 0 ? (
                <div className="empty">
                  <h3>No videos found</h3>
                  <p>Try another category or search YouTube above.</p>
                </div>
              ) : (
                <div className="grid">
                  {list.map((v, i) => (
                    <VideoCard
                      key={v.id}
                      video={v}
                      index={i}
                      onSelect={setModalVideo}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer>
        Playverse · Powered by YouTube Data API · Built with Next.js
      </footer>

      {modalVideo && (
        <VideoModal
          video={modalVideo}
          onClose={() => setModalVideo(null)}
          onSelect={setModalVideo}
        />
      )}
    </>
  );
}

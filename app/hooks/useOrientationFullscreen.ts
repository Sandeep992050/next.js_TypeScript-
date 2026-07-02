"use client";

import { useCallback, useEffect, useRef, useState, RefObject } from "react";

interface FullscreenEl extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}
interface FullscreenDoc extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}
type OrientationLockType = "landscape" | "portrait" | "landscape-primary" | "portrait-primary";
interface OrientationLock {
  lock?: (orientation: OrientationLockType) => Promise<void>;
  unlock?: () => void;
}

const MOBILE_QUERY = "(max-width: 900px)";
const LANDSCAPE_QUERY = "(orientation: landscape)";
const PORTRAIT_QUERY = "(orientation: portrait)";

export function useOrientationFullscreen(ref: RefObject<HTMLElement | null>) {
  const [fullscreen, setFullscreen] = useState(false);
  const [forcedLandscape, setForcedLandscape] = useState(false);
  const isManualRef = useRef(false);
  const fullscreenRef = useRef(false);
  const queriesRef = useRef<{ mobile: MediaQueryList; landscape: MediaQueryList; portrait: MediaQueryList } | null>(null);

  const setFullscreenState = useCallback((value: boolean) => {
    fullscreenRef.current = value;
    setFullscreen(value);
  }, []);

  const requestNativeFullscreen = useCallback(() => {
    const el = ref.current as FullscreenEl | null;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => { });
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  }, [ref]);

  const exitNativeFullscreen = useCallback(() => {
    const doc = document as FullscreenDoc;
    if (doc.fullscreenElement) doc.exitFullscreen().catch(() => { });
    else if (doc.webkitFullscreenElement) doc.webkitExitFullscreen?.();
  }, []);

  const exitAll = useCallback(() => {
    exitNativeFullscreen();
    isManualRef.current = false;
    setFullscreenState(false);
    setForcedLandscape(false);
    try {
      (screen.orientation as unknown as OrientationLock | undefined)?.unlock?.();
    } catch {
      /* orientation unlock not supported */
    }
  }, [exitNativeFullscreen, setFullscreenState]);

  useEffect(() => {
    const mobileQuery = window.matchMedia(MOBILE_QUERY);
    const landscapeQuery = window.matchMedia(LANDSCAPE_QUERY);
    const portraitQuery = window.matchMedia(PORTRAIT_QUERY);
    queriesRef.current = { mobile: mobileQuery, landscape: landscapeQuery, portrait: portraitQuery };

    let syncQueued = false;
    const sync = () => {
      syncQueued = false;
      const shouldAuto = mobileQuery.matches && landscapeQuery.matches;
      if (shouldAuto) {
        isManualRef.current = false;
        setFullscreenState(true);
        setForcedLandscape(false);
        requestNativeFullscreen();
      } else if (!isManualRef.current) {
        exitNativeFullscreen();
        setFullscreenState(false);
      }
      // Rotating back to portrait always exits any manual/forced state too.
      if (!landscapeQuery.matches) {
        isManualRef.current = false;
        setForcedLandscape(false);
        setFullscreenState(false);
      }
    };
    // Rotation fires both media-query listeners back to back; collapse
    // them into a single sync pass instead of running it twice.
    const scheduleSync = () => {
      if (syncQueued) return;
      syncQueued = true;
      queueMicrotask(sync);
    };

    sync();

    const onFullscreenChange = () => {
      const doc = document as FullscreenDoc;
      const active = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!active) {
        isManualRef.current = false;
        setForcedLandscape(false);
        if (!landscapeQuery.matches) setFullscreenState(false);
      }
    };

    mobileQuery.addEventListener("change", scheduleSync);
    landscapeQuery.addEventListener("change", scheduleSync);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);

    return () => {
      queriesRef.current = null;
      mobileQuery.removeEventListener("change", scheduleSync);
      landscapeQuery.removeEventListener("change", scheduleSync);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, [ref, requestNativeFullscreen, exitNativeFullscreen, setFullscreenState]);

  const toggleFullscreen = useCallback(async () => {
    if (fullscreenRef.current) {
      exitAll();
      return;
    }

    requestNativeFullscreen();
    isManualRef.current = true;
    setFullscreenState(true);

    const queries = queriesRef.current;
    const isMobile = queries ? queries.mobile.matches : window.matchMedia(MOBILE_QUERY).matches;
    const isPortrait = queries ? queries.portrait.matches : window.matchMedia(PORTRAIT_QUERY).matches;
    if (isMobile && isPortrait) {
      const orientation = screen.orientation as unknown as OrientationLock | undefined;
      try {
        await orientation?.lock?.("landscape");
      } catch {

      }

      const landscapeNow = queries ? queries.landscape.matches : window.matchMedia(LANDSCAPE_QUERY).matches;
      if (!landscapeNow) {
        setForcedLandscape(true);
      }
    }
  }, [exitAll, requestNativeFullscreen, setFullscreenState]);

  return { isFullscreen: fullscreen, forcedLandscape, toggleFullscreen };
}

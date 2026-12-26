import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORAGE_KEY = "inspecto_scroll_positions_v1";
const MAX_STORED_ENTRIES = 120;

function readStorage(): Record<string, number> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStorage(map: Record<string, number>) {
  try {
    const keys = Object.keys(map);
    if (keys.length > MAX_STORED_ENTRIES) {
      const trimmed: Record<string, number> = {};
      for (const k of keys.slice(-MAX_STORED_ENTRIES)) {
        trimmed[k] = map[k];
      }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Global scroll restoration for all Inspecto pages:
 * - Continuously records each route's scroll position (by history key & path+search).
 * - On Back/Forward (POP) navigation, restores the exact previous scroll position,
 *   waiting for async data/layout expansion via ResizeObserver without fighting manual scroll.
 * - On forward (PUSH) navigation to a different pathname, scrolls cleanly to the top.
 */
export function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positionsRef = useRef<Record<string, number>>(readStorage());
  const prevPathnameRef = useRef<string>(location.pathname);
  const currentKeyRef = useRef<string>(location.key);
  const currentUrlRef = useRef<string>(`${location.pathname}${location.search}`);

  // Disable browser's built-in scroll restoration so it doesn't override async SPA restoration
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Continuously save scroll position for the active route
  useEffect(() => {
    currentKeyRef.current = location.key;
    currentUrlRef.current = `${location.pathname}${location.search}`;

    let rafId = 0;
    const saveNow = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const map = positionsRef.current;
      map[`k:${currentKeyRef.current}`] = y;
      map[`u:${currentUrlRef.current}`] = y;
      writeStorage(map);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        saveNow();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [location.key, location.pathname, location.search]);

  // Restore scroll on POP, or scroll to top on PUSH to a new pathname
  useEffect(() => {
    const prevPath = prevPathnameRef.current;
    prevPathnameRef.current = location.pathname;

    const map = positionsRef.current;
    const urlKey = `u:${location.pathname}${location.search}`;
    const entryKey = `k:${location.key}`;

    if (navigationType !== "POP") {
      // Only scroll to top when moving to a different page (not when tweaking query filters on the same page)
      if (prevPath !== location.pathname) {
        window.scrollTo(0, 0);
      }
      return;
    }

    const savedY = map[entryKey] ?? map[urlKey];
    if (typeof savedY !== "number" || savedY <= 0) {
      return;
    }

    let cancelled = false;
    const cancel = () => {
      cancelled = true;
      cleanup();
    };

    const tryRestore = () => {
      if (cancelled) return;
      window.scrollTo(0, savedY);
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (maxScroll >= savedY && Math.abs((window.scrollY || 0) - savedY) <= 2) {
        cancelled = true;
        cleanup();
      }
    };

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            tryRestore();
          })
        : null;

    if (observer && document.body) {
      observer.observe(document.body);
    }

    const onUserInteract = () => cancel();
    window.addEventListener("wheel", onUserInteract, { passive: true });
    window.addEventListener("touchstart", onUserInteract, { passive: true });
    window.addEventListener("mousedown", onUserInteract, { passive: true });

    // Immediate attempt + next-frame attempt + safety timeout
    const raf1 = window.requestAnimationFrame(() => {
      tryRestore();
    });
    const timer = window.setTimeout(() => {
      tryRestore();
      cleanup();
    }, 1500);

    function cleanup() {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener("wheel", onUserInteract);
      window.removeEventListener("touchstart", onUserInteract);
      window.removeEventListener("mousedown", onUserInteract);
    }

    return cleanup;
  }, [location.key, location.pathname, location.search, navigationType]);

  return null;
}

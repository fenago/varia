/**
 * After a deploy, a tab opened on the previous build asks for code files (assets/*-HASH.js)
 * that no longer exist. Reload once onto the new build instead of showing a blank page.
 */
import { lazy, type ComponentType } from "react";

const KEY = "varia.reloadedForNewBuild";

export function isStaleBuildError(e: unknown): boolean {
  const m = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|ChunkLoadError|Unable to preload CSS|MIME type/i.test(m);
}

/** Reload once per 30 s; returns false if we already tried (so the caller shows an error instead of looping). */
export function reloadForNewBuild(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* storage blocked: still try once */
  }
  window.location.reload();
  return true;
}

/** React.lazy that reloads onto the new build when its code file is gone. */
export function lazyRetry<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((e) => {
      if (isStaleBuildError(e) && reloadForNewBuild()) return new Promise<{ default: T }>(() => {});
      throw e;
    }),
  );
}

export function installStaleBuildReload() {
  window.addEventListener("vite:preloadError", (ev) => {
    if (reloadForNewBuild()) ev.preventDefault();
  });
}

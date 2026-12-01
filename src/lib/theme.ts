import { create } from "zustand";

/** The user's choice. "system" follows the OS `prefers-color-scheme`. */
export type ThemePref = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_KEY = "varia.theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function isPref(v: unknown): v is ThemePref {
  return v === "light" || v === "dark" || v === "system";
}

function readPref(): ThemePref {
  try {
    const v = globalThis.localStorage?.getItem(THEME_KEY);
    return isPref(v) ? v : "system";
  } catch {
    return "system";
  }
}

function writePref(pref: ThemePref): void {
  try {
    globalThis.localStorage?.setItem(THEME_KEY, pref);
  } catch {
    /* private mode / blocked storage: the choice lasts for this page only */
  }
}

function systemIsDark(): boolean {
  try {
    return typeof matchMedia === "function" && matchMedia(DARK_QUERY).matches;
  } catch {
    return false;
  }
}

export function resolveTheme(pref: ThemePref): ResolvedTheme {
  return pref === "system" ? (systemIsDark() ? "dark" : "light") : pref;
}

function apply(pref: ThemePref): ResolvedTheme {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.themePref = pref;
  }
  return resolved;
}

interface ThemeState {
  theme: ThemePref;
  resolved: ResolvedTheme;
  setTheme: (theme: ThemePref) => void;
}

export const useTheme = create<ThemeState>()((set) => ({
  theme: readPref(),
  resolved: resolveTheme(readPref()),
  setTheme: (theme) => {
    writePref(theme);
    set({ theme, resolved: apply(theme) });
  },
}));

let started = false;

/** Apply the saved theme to <html> and follow OS changes while the choice is "system". Safe to call twice. */
export function initTheme(): void {
  const { theme } = useTheme.getState();
  useTheme.setState({ resolved: apply(theme) });
  if (started || typeof matchMedia !== "function") return;
  started = true;
  try {
    const mq = matchMedia(DARK_QUERY);
    const onChange = () => {
      const { theme: pref } = useTheme.getState();
      if (pref === "system") useTheme.setState({ resolved: apply(pref) });
    };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
  } catch {
    /* no matchMedia support: stays on the resolved value */
  }
  // Another tab changed the choice.
  try {
    window.addEventListener("storage", (e) => {
      if (e.key !== THEME_KEY) return;
      const pref = isPref(e.newValue) ? e.newValue : "system";
      useTheme.setState({ theme: pref, resolved: apply(pref) });
    });
  } catch {
    /* not in a browser */
  }
}

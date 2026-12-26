export const THEME_STORAGE_KEY = "mercury.theme.v1";

export type ThemeMode = "light" | "dark" | "system";
export type AccentId =
  | "sky"
  | "ocean"
  | "mint"
  | "indigo"
  | "purple"
  | "pink"
  | "orange"
  | "slate";
export type FontSizeId = "sm" | "md" | "lg";

export type ThemePreferences = {
  mode: ThemeMode;
  accent: AccentId;
  fontSize: FontSizeId;
};

export const DEFAULT_THEME: ThemePreferences = {
  mode: "light",
  accent: "sky",
  fontSize: "md",
};

export const ACCENT_OPTIONS: {
  id: AccentId;
  label: string;
  swatch: string;
  hint: string;
}[] = [
  {
    id: "sky",
    label: "Blue",
    swatch: "#007AFF",
    hint: "System blue",
  },
  {
    id: "ocean",
    label: "Teal",
    swatch: "#64D2FF",
    hint: "Light teal",
  },
  {
    id: "mint",
    label: "Green",
    swatch: "#30D158",
    hint: "System green",
  },
  {
    id: "indigo",
    label: "Indigo",
    swatch: "#5856D6",
    hint: "System indigo",
  },
  {
    id: "purple",
    label: "Purple",
    swatch: "#AF52DE",
    hint: "System purple",
  },
  {
    id: "pink",
    label: "Pink",
    swatch: "#FF2D55",
    hint: "System pink",
  },
  {
    id: "orange",
    label: "Orange",
    swatch: "#FF9F0A",
    hint: "System orange",
  },
  {
    id: "slate",
    label: "Graphite",
    swatch: "#636366",
    hint: "Neutral graphite",
  },
];

const ACCENT_IDS = new Set<AccentId>(ACCENT_OPTIONS.map((o) => o.id));

export const FONT_SIZE_OPTIONS: {
  id: FontSizeId;
  label: string;
  scale: string;
}[] = [
  { id: "sm", label: "Small", scale: "0.92" },
  { id: "md", label: "Default", scale: "1" },
  { id: "lg", label: "Large", scale: "1.08" },
];

export const MODE_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
];

export function parseThemePreferences(raw: unknown): ThemePreferences {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_THEME };
  const value = raw as Partial<ThemePreferences>;
  return {
    mode:
      value.mode === "light" || value.mode === "dark" || value.mode === "system"
        ? value.mode
        : DEFAULT_THEME.mode,
    accent:
      value.accent && ACCENT_IDS.has(value.accent as AccentId)
        ? (value.accent as AccentId)
        : DEFAULT_THEME.accent,
    fontSize:
      value.fontSize === "sm" ||
      value.fontSize === "md" ||
      value.fontSize === "lg"
        ? value.fontSize
        : DEFAULT_THEME.fontSize,
  };
}

export function readStoredTheme(): ThemePreferences {
  if (typeof window === "undefined") return { ...DEFAULT_THEME };
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME };
    return parseThemePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function writeStoredTheme(prefs: ThemePreferences) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(prefs));
}

export function resolveDarkMode(mode: ThemeMode): boolean {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyThemePreferences(prefs: ThemePreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const dark = resolveDarkMode(prefs.mode);
  root.classList.toggle("dark", dark);
  root.dataset.accent = prefs.accent;
  root.dataset.fontSize = prefs.fontSize;
  const scale =
    FONT_SIZE_OPTIONS.find((o) => o.id === prefs.fontSize)?.scale ?? "1";
  root.style.setProperty("--app-font-scale", scale);
}

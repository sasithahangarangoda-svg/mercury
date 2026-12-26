"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  applyThemePreferences,
  DEFAULT_THEME,
  readStoredTheme,
  writeStoredTheme,
  type AccentId,
  type FontSizeId,
  type ThemeMode,
  type ThemePreferences,
} from "@/lib/theme/preferences";

type ThemeContextValue = {
  preferences: ThemePreferences;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentId) => void;
  setFontSize: (fontSize: FontSizeId) => void;
  resetTheme: () => void;
  saving: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

async function persistTheme(prefs: ThemePreferences) {
  const response = await fetch("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ theme: prefs }),
  });
  if (!response.ok) {
    throw new Error("Failed to save theme");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] =
    useState<ThemePreferences>(DEFAULT_THEME);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const skipNextPersist = useRef(true);

  useEffect(() => {
    const cached = readStoredTheme();
    setPreferences(cached);
    applyThemePreferences(cached);

    void (async () => {
      try {
        const response = await fetch("/api/settings");
        if (!response.ok) {
          setReady(true);
          return;
        }
        const data = (await response.json()) as {
          theme?: ThemePreferences;
        };
        if (data.theme) {
          skipNextPersist.current = true;
          setPreferences(data.theme);
          applyThemePreferences(data.theme);
          writeStoredTheme(data.theme);
        }
      } catch {
        // offline / unauthenticated — keep cache
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyThemePreferences(preferences);
    writeStoredTheme(preferences);

    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }

    const handle = window.setTimeout(() => {
      setSaving(true);
      void persistTheme(preferences)
        .catch(() => {
          // keep UI theme even if save fails
        })
        .finally(() => setSaving(false));
    }, 250);

    return () => window.clearTimeout(handle);
  }, [preferences, ready]);

  useEffect(() => {
    if (preferences.mode !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyThemePreferences(preferences);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preferences]);

  const setMode = useCallback((mode: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, mode }));
  }, []);

  const setAccent = useCallback((accent: AccentId) => {
    setPreferences((prev) => ({ ...prev, accent }));
  }, []);

  const setFontSize = useCallback((fontSize: FontSizeId) => {
    setPreferences((prev) => ({ ...prev, fontSize }));
  }, []);

  const resetTheme = useCallback(() => {
    setPreferences({ ...DEFAULT_THEME });
  }, []);

  const value = useMemo(
    () => ({
      preferences,
      setMode,
      setAccent,
      setFontSize,
      resetTheme,
      saving,
    }),
    [preferences, setMode, setAccent, setFontSize, resetTheme, saving]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useThemePreferences() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemePreferences must be used within ThemeProvider");
  }
  return ctx;
}

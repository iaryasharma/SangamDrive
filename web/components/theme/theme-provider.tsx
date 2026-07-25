"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  THEME_STORAGE_KEY,
  applyThemeClass,
  type ThemeMode,
} from "@/lib/theme";

type ThemeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredMode(): ThemeMode {
  if (typeof window === "undefined") {
    return "light";
  }
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "dark") return "dark";
  // light, system (legacy), missing, or anything else → light
  return "light";
}

/**
 * Minimal external store around the persisted theme, so the provider reads it
 * through useSyncExternalStore (SSR-safe, no setState-in-effect) while same-tab
 * writes and cross-tab `storage` events both notify subscribers.
 */
const listeners = new Set<() => void>();
let storageBound = false;

function handleStorage(event: StorageEvent) {
  if (event.key === THEME_STORAGE_KEY) {
    for (const listener of listeners) listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!storageBound && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
    storageBound = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

function writeMode(next: ThemeMode) {
  window.localStorage.setItem(THEME_STORAGE_KEY, next);
  applyThemeClass(next);
  for (const listener of listeners) listener();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(
    subscribe,
    readStoredMode,
    (): ThemeMode => "light",
  );

  // Keep the DOM class in sync with the resolved mode and retire the legacy
  // "system" preference. Touches only external systems (DOM + localStorage).
  useEffect(() => {
    applyThemeClass(mode);
    if (window.localStorage.getItem(THEME_STORAGE_KEY) === "system") {
      writeMode("light");
    }
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => writeMode(next), []);

  const cycleMode = useCallback(() => {
    writeMode(readStoredMode() === "light" ? "dark" : "light");
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, setMode, cycleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}

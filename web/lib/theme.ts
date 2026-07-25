export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "sangamdrive-theme";

export function applyThemeClass(mode: ThemeMode) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(mode);
  root.style.colorScheme = mode;
}

/** Inline script for first paint — keep in sync with applyThemeClass. Default: light. */
export const themeInitScript = `
(function(){
  try {
    var key = '${THEME_STORAGE_KEY}';
    var mode = localStorage.getItem(key);
    var resolved = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.classList.add(resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {
    document.documentElement.classList.add('light');
    document.documentElement.style.colorScheme = 'light';
  }
})();
`;

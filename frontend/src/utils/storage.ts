import type { ToolOptionValues } from '../tools/types';

const KEYS = {
  theme: 'dev-toolbench:theme',
  favourites: 'dev-toolbench:favourites',
  recent: 'dev-toolbench:recent',
  toolOptionsPrefix: 'dev-toolbench:options:',
} as const;

export type Theme = 'light' | 'dark';

/** The theme Windows / the browser is set to. */
export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

/** A theme the user picked that differs from the system, or null when following the system. */
export function loadSavedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return null;
}

export function loadTheme(): Theme {
  return loadSavedTheme() ?? systemTheme();
}

/**
 * Remembers a picked theme only while it differs from the system theme. Picking the system's own
 * theme clears it, so the app goes back to following the system (e.g. Windows switching at night).
 */
export function saveTheme(theme: Theme): void {
  try {
    if (theme === systemTheme()) localStorage.removeItem(KEYS.theme);
    else localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadFavourites(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.favourites);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavourites(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.favourites, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.recent);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRecent(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.recent, JSON.stringify(ids.slice(0, 10)));
  } catch {
    // ignore
  }
}

export function loadToolOptions(toolId: string, defaults: ToolOptionValues): ToolOptionValues {
  try {
    const raw = localStorage.getItem(KEYS.toolOptionsPrefix + toolId);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return defaults;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function saveToolOptions(toolId: string, values: ToolOptionValues): void {
  try {
    localStorage.setItem(KEYS.toolOptionsPrefix + toolId, JSON.stringify(values));
  } catch {
    // ignore
  }
}

const EXPANDED_KEY = 'dev-toolbench:sidebar-expanded-v2';
const REFERENCE_KEY = 'dev-toolbench:reference-open';

export function loadExpandedCategories(): string[] {
  try {
    const raw = localStorage.getItem(EXPANDED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveExpandedCategories(names: string[]): void {
  try {
    localStorage.setItem(EXPANDED_KEY, JSON.stringify(names));
  } catch {
    // ignore
  }
}

/** Whether the "syntax reference" panel is shown; open unless the user closed it. */
export function loadReferenceOpen(): boolean {
  try {
    return localStorage.getItem(REFERENCE_KEY) !== 'closed';
  } catch {
    return true;
  }
}

export function saveReferenceOpen(open: boolean): void {
  try {
    localStorage.setItem(REFERENCE_KEY, open ? 'open' : 'closed');
  } catch {
    // ignore
  }
}

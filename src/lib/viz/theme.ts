/** Reads CSS custom properties so canvas drawing follows the site's light/dark theme. */
export interface ThemeColors {
  text: string;
  muted: string;
  border: string;
  accent: string;
  bg: string;
}

const FALLBACK: ThemeColors = {
  text: '#16191d',
  muted: '#5b6471',
  border: '#d9dde2',
  accent: '#2563eb',
  bg: '#ffffff',
};

export function readTheme(element: Element | null): ThemeColors {
  if (!element || typeof window === 'undefined') return FALLBACK;
  const style = getComputedStyle(element);
  const get = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;

  return {
    text: get('--text', FALLBACK.text),
    muted: get('--text-muted', FALLBACK.muted),
    border: get('--border', FALLBACK.border),
    accent: get('--accent', FALLBACK.accent),
    bg: get('--bg', FALLBACK.bg),
  };
}

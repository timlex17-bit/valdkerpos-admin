/**
 * The colour tokens in style.css switch on <html data-theme="dark">, so the
 * theme has to live on the document root - not on a layout element, which
 * modals teleported to <body> would sit outside of. index.html applies the
 * saved choice before first paint; this keeps it in sync afterwards.
 */
export const THEME_STORAGE_KEY = 'valdker_theme_dark'

export function applyTheme(isDark: boolean): void {
  if (isDark) {
    document.documentElement.dataset.theme = 'dark'
  } else {
    delete document.documentElement.dataset.theme
  }
}

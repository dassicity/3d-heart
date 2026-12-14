/**
 * Colours live as CSS custom properties in style.css (LightScope light
 * theme — the only theme). The 3-D scene reads the same tokens so the page
 * and the materials never disagree.
 */

/** Current value of a CSS custom property, e.g. token("--series-1"). */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

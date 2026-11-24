/**
 * The CSS `zoom` in effect on an element. The app zooms <html> to 0.9 on
 * 1080p monitors and 1.1 on 1440p (DESIGN.md §6, layout.tsx).
 *
 * Pointer coordinates and getBoundingClientRect() are VISUAL pixels, but an
 * inline `left` / `top` / `width` inside a zoomed element renders at
 * `value × zoom`. Anything positioned from a measured rect must be divided by
 * this factor, or it lands (zoom − 1) × its distance from the origin off and
 * scaled — the tampon preview showed the stamp ~10 % off where it was saved
 * (QA Chiffreur #015). tutorial-launcher.tsx documents the same trap.
 */
export function effectiveZoom(el?: Element | null): number {
  const own = (el as (Element & { currentCSSZoom?: number }) | null | undefined)?.currentCSSZoom;
  if (typeof own === 'number' && own > 0) return own;
  if (typeof document === 'undefined') return 1;
  const root = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-zoom'));
  return Number.isFinite(root) && root > 0 ? root : 1;
}

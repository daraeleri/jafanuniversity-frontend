/**
 * mosaic.ts — the shared DNA of the home page's mosaic image
 * sections (the Impact pin-board and the Programs statement board).
 *
 * `mosaicRand` is a deterministic pseudo-random in [0, 1): the same
 * (row, col) always yields the same value, so server and client
 * render the identical pattern — no hydration mismatch — and the
 * collage looks the same on every reload.
 *
 * Cell *meanings* stay local to each section (solid palette blocks,
 * duotone tints, photo crops…) — they just map this hash to their own
 * thresholds, tuned per layout.
 */
export function mosaicRand(row: number, col: number) {
  const x = Math.sin(row * 127.1 + col * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

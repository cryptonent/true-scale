export const clamp = (x) => Math.max(0, Math.min(1, x));
export const mix = (a, b, u) => a + (b - a) * u;
export function ease(a, b, t) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}

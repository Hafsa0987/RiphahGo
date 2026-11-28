/** Mix a #RRGGBB colour with another one. amount 0..1 */
export function mix(hex: string, with_: string, amount: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(with_);
  const r = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return "#" + r.map((v) => v.toString(16).padStart(2, "0")).join("");
}
export const darken = (hex: string, amt = 0.35) => mix(hex, "#000000", amt);
export const lighten = (hex: string, amt = 0.35) => mix(hex, "#FFFFFF", amt);

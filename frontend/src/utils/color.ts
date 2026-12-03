/** Assombrit (amount < 0) ou eclaircit (amount > 0) une couleur hexadecimale. */
export function shade(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/./g, (c) => c + c) : clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const mix = (c: number) => (amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = clamp(mix((num >> 16) & 255));
  const g = clamp(mix((num >> 8) & 255));
  const b = clamp(mix(num & 255));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

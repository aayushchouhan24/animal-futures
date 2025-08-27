import type { Color } from "three";

export function packColorToFloat(color: Color | undefined): number {
  if (!color) return 0;

  const r = Math.floor(color.r * 255.0);
  const g = Math.floor(color.g * 255.0);
  const b = Math.floor(color.b * 255.0);

  return r * 65536 + g * 256 + b;
}
import path from "path";

const cache = new Map<string, Promise<string | null>>();

/** The hover card's colour for a thumbnail: its dominant colour (sharp),
 *  kept in hue but darkened to the depth of the --tone-* tokens. Computed
 *  when the loaders run (at build time for the static pages). */
export function thumbnailTint(src: string): Promise<string | null> {
  let hit = cache.get(src);
  if (!hit) {
    hit = dominant(src);
    cache.set(src, hit);
  }
  return hit;
}

async function dominant(src: string): Promise<string | null> {
  if (!src.startsWith("/")) return null;
  try {
    const { default: sharp } = await import("sharp");
    const { dominant: c } = await sharp(path.join(process.cwd(), "public", src)).stats();
    return darken(c.r, c.g, c.b);
  } catch {
    return null;
  }
}

/** Same hue, saturation capped at 45%, lightness 12%. */
function darken(r: number, g: number, b: number): string {
  const [h, s] = hsl(r / 255, g / 255, b / 255);
  return `hsl(${Math.round(h)} ${Math.round(Math.min(s, 0.45) * 100)}% 12%)`;
}

function hsl(r: number, g: number, b: number): [number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s];
}

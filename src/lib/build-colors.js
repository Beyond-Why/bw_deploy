// Shared by the loaders and scripts/validate-content.js.
const NAMED = require("./build-colors.json");

/** Text drawn on a build colour (globals.css dark text-primary and
 *  text-secondary, and the lighter grey used for muted text there). */
const TEXT_ON_COLOR = { primary: "#E8E0D6", secondary: "#B0A89E", muted: "#A69F96" };

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, "0")).join("").toUpperCase();

function luminance(hex) {
  const [r, g, b] = channels(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** `color:` from a build's frontmatter: one of the six names or #rrggbb.
 *  The glow is the brightest point of the banner (about 1.35× the base,
 *  as in the named set). Null if unset or invalid. */
function resolveBuildColor(value) {
  if (value == null || value === "") return null;
  const v = String(value).trim();
  if (NAMED[v.toLowerCase()]) return { name: v.toLowerCase(), ...NAMED[v.toLowerCase()] };
  if (!/^#[0-9a-f]{6}$/i.test(v)) return null;
  const base = v.toUpperCase();
  return { name: null, base, glow: toHex(channels(base).map((c) => c * 1.35 + 2)) };
}

/** The lowest contrast of any banner text on the colour's glow. */
function worstTextContrast(color) {
  return Math.min(...Object.values(TEXT_ON_COLOR).map((t) => contrast(t, color.glow)));
}

module.exports = { BUILD_COLOR_NAMES: Object.keys(NAMED), TEXT_ON_COLOR, contrast, resolveBuildColor, worstTextContrast };

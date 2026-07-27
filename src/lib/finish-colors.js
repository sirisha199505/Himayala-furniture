// Maps a finish name to a swatch colour.
//
// The finish editor's colour picker opens on a default brown, so a finish added
// without touching it saves that brown whatever it's called — which is how
// "navy blue" ended up showing a tan dot. Suggesting a colour from the name
// makes the common case right without taking the picker away.
//
// Covers CSS colour names plus the wood/upholstery vocabulary this catalogue
// actually uses.
const FINISH_COLORS = {
  // Woods
  walnut: "#5b3a29", teak: "#b5651d", oak: "#c8a165", mahogany: "#6f2f1e",
  rosewood: "#65000b", ebony: "#2b2b2b", maple: "#d9b382", pine: "#d8c49a",
  sheesham: "#7b4b2a", acacia: "#a9743f", birch: "#e3cba5", cedar: "#a5613b",

  // Neutrals
  white: "#ffffff", ivory: "#fffff0", cream: "#fffdd0", natural: "#e8dcc8",
  beige: "#d9c7a8", sand: "#e0cda9", tan: "#d2b48c", taupe: "#8b7d6b",
  stone: "#a8a29e", "stone grey": "#a8a29e", "stone gray": "#a8a29e",
  grey: "#808080", gray: "#808080", silver: "#c0c0c0", slate: "#708090",
  charcoal: "#36454f", graphite: "#3b3b3b", black: "#111111",

  // Browns
  brown: "#8a6d3b", chocolate: "#4a2c17", espresso: "#3c2f2f", mocha: "#6f4e37",
  coffee: "#4b3621", honey: "#d99a2b", amber: "#c07b18",

  // Colours
  navy: "#1b2a4a", "navy blue": "#1b2a4a", blue: "#1d4ed8",
  "royal blue": "#1e40af", teal: "#0f6f76", turquoise: "#30a5a5",
  green: "#2e7d32", "forest green": "#1f4d2e", olive: "#6b6b23", sage: "#9caf88",
  mint: "#a8d5ba", red: "#b3261e", burgundy: "#6d1b2e", maroon: "#5c1a1b",
  rust: "#b7410e", terracotta: "#c2603f", orange: "#d2691e",
  mustard: "#d4a017", yellow: "#e3b505", gold: "#c9a227", bronze: "#a9762f",
  copper: "#a45a2a", pink: "#e8a0ad", "pale pink": "#f0cdd4",
  blush: "#dc9a9a", rose: "#c76b78", purple: "#6b3fa0", lavender: "#b39ddb",
  plum: "#5c3b58", cognac: "#9a5b34", camel: "#c19a6b", wine: "#722f37"
};

// The colour the finish editor opens on. A value equal to this is treated as
// "not chosen yet", so typing a name can still fill it in.
export const DEFAULT_FINISH_HEX = "#8a6d3b";

/**
 * Best-guess swatch colour for a finish name, or null when nothing matches.
 * Tries the whole name first ("pale pink"), then the longest matching word
 * ("Deep Walnut" -> walnut), so descriptive prefixes don't defeat it.
 */
export function suggestFinishHex(name) {
  const clean = String(name ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!clean) return null;
  if (FINISH_COLORS[clean]) return FINISH_COLORS[clean];

  // Try adjacent word pairs ("stone grey" inside "light stone grey").
  const words = clean.split(" ");
  for (let i = 0; i < words.length - 1; i++) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (FINISH_COLORS[pair]) return FINISH_COLORS[pair];
  }
  // Then any single word, last one first — "Brushed Navy" reads as navy.
  for (let i = words.length - 1; i >= 0; i--) {
    if (FINISH_COLORS[words[i]]) return FINISH_COLORS[words[i]];
  }
  return null;
}

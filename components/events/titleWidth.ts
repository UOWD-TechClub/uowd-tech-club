// How wide an event title's words are, so the title can be sized to keep each
// word on one line whatever its letters: "PYTHON" is wider than "CODING".

/** Each capital's width in Chakra Petch Bold, the display font, in ems. */
const WIDTHS: Readonly<Record<string, number>> = {
  A: 0.646, B: 0.67, C: 0.655, D: 0.688, E: 0.606, F: 0.576, G: 0.676, H: 0.698, I: 0.276,
  J: 0.58, K: 0.651, L: 0.561, M: 0.801, N: 0.697, O: 0.7, P: 0.646, Q: 0.7, R: 0.675,
  S: 0.637, T: 0.584, U: 0.7, V: 0.65, W: 0.879, X: 0.652, Y: 0.634, Z: 0.583,
  "0": 0.652, "1": 0.382, "2": 0.574, "3": 0.603, "4": 0.579, "5": 0.606, "6": 0.622,
  "7": 0.522, "8": 0.638, "9": 0.627, "&": 0.662, "-": 0.432, "'": 0.256, "’": 0.234,
  ".": 0.238, ",": 0.238, ":": 0.232, "!": 0.274, "?": 0.562, "+": 0.564, "/": 0.522,
  "#": 0.717, "(": 0.348, ")": 0.348,
};

/** For any other character: as wide as the widest capital, so it never overflows. */
const UNKNOWN = 0.88;

/** The least a letter counts for, so words of narrow letters don't run larger than the rest. */
const TYPICAL = 0.64;

/** The width in ems of a title's widest word, set in capitals. */
export function widestWord(title: string): number {
  const widths = title
    .toUpperCase()
    .split(/\s+/)
    .map((word) => {
      const letters = [...word];
      const drawn = letters.reduce((sum, letter) => sum + (WIDTHS[letter] ?? UNKNOWN), 0);
      return Math.max(drawn, letters.length * TYPICAL);
    });
  return Number(Math.max(...widths, TYPICAL).toFixed(3));
}

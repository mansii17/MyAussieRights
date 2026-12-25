/**
 * Removes citation markers that don't match a real source, and returns the
 * source numbers that were actually cited, in order of first appearance.
 */
export function checkCitations(answer: string, sourceCount: number) {
  const cited: number[] = [];
  const text = answer
    // Models sometimes write [1, 2]; the page expects [1][2].
    .replace(/\[(\d+(?:\s*,\s*\d+)+)\]/g, (_, list: string) =>
      list.split(",").map((n) => `[${n.trim()}]`).join(""))
    .replace(/ ?\[(\d+)\]/g, (marker, digits: string) => {
      const n = Number(digits);
      if (n < 1 || n > sourceCount) return "";
      if (!cited.includes(n)) cited.push(n);
      return marker;
    });
  return { text, cited };
}

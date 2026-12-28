// A small version of the checks in Aegis: near-identical comments posted three
// or more times are a bot flood, and patterns catch piracy links and attacks.

export type Verdict = "fine" | "bot" | "piracy" | "attack";

const PIRACY = [/full movie/i, /free download/i, /torrent/i, /leaked (print|copy)/i];
const ATTACK = [/you('re| are| look) (so )?(ugly|terrible|pathetic|stupid)/i, /nobody (likes|wants) you/i];

/** How alike two strings are, 0 to 1, by shared letter pairs */
export function likeness(a: string, b: string) {
  const pairs = (s: string) => {
    const t = s.toLowerCase().replace(/\s+/g, " ");
    return Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2));
  };
  const left = pairs(a);
  const right = pairs(b);
  if (!left.length || !right.length) return 0;
  const pool = [...right];
  let shared = 0;
  for (const p of left) {
    const at = pool.indexOf(p);
    if (at >= 0) {
      shared++;
      pool.splice(at, 1);
    }
  }
  return (2 * shared) / (left.length + right.length);
}

export function check(comments: string[]): Verdict[] {
  return comments.map((c) => {
    if (comments.filter((o) => likeness(c, o) > 0.85).length >= 3) return "bot";
    if (PIRACY.some((p) => p.test(c))) return "piracy";
    if (ATTACK.some((p) => p.test(c))) return "attack";
    return "fine";
  });
}

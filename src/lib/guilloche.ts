// Fine-line rosettes like the ones printed on banknotes and certificates.
// Each name always gives the same pattern.

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function rosette(text: string, size = 300): string[] {
  let s = hash(text);
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0) / 4294967296);
  const petals = 5 + Math.floor(rnd() * 8);
  const inner = petals * (2 + Math.floor(rnd() * 2));
  const twist = 0.5 + rnd() * 0.9;
  const swell = 0.16 + rnd() * 0.13;
  const fine = 0.04 + rnd() * 0.05;
  const paths: string[] = [];
  const rings = 24;
  for (let k = 0; k < rings; k++) {
    const f = k / (rings - 1);
    const base = size * (0.1 + 0.33 * f);
    const pts: string[] = [];
    const steps = 300;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = base * (1 + swell * Math.sin(petals * a + f * Math.PI * 2 * twist) + fine * Math.sin(inner * a - f * Math.PI * 4));
      pts.push(`${(size / 2 + Math.cos(a) * r).toFixed(1)} ${(size / 2 + Math.sin(a) * r).toFixed(1)}`);
    }
    paths.push(`M${pts.join("L")}Z`);
  }
  return paths;
}

import { type BufferGeometry, ExtrudeGeometry, type Shape, ShapePath } from "three";
import raw from "./glyphs.json";

export type Face = "wide" | "slim" | "text";
type Op = [string, ...number[]];
type Glyph = { w: number; d: Op[] };
const faces = raw as unknown as Record<Face, Record<string, Glyph>>;
const cache = new Map<string, BufferGeometry>();

export const advance = (face: Face, c: string) => faces[face][c]?.w ?? 0.3;

/** Solid letter, one unit per em, centred on itself. `dx` and `dy` are where its centre sat. */
export function letter(face: Face, c: string, bevels: number): BufferGeometry {
  const key = `${face}${c}${bevels}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const path = new ShapePath();
  for (const [op, ...n] of faces[face][c].d) {
    if (op === "M") path.moveTo(n[0], n[1]);
    else if (op === "L") path.lineTo(n[0], n[1]);
    else if (op === "Q") path.quadraticCurveTo(n[0], n[1], n[2], n[3]);
    else if (op === "C") path.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
  }
  const shapes: Shape[] = path.toShapes();
  const big = face !== "text";
  const g = new ExtrudeGeometry(shapes, {
    depth: big ? 0.16 : 0.1,
    bevelEnabled: true,
    bevelThickness: big ? 0.035 : 0.014,
    bevelSize: big ? 0.022 : 0.008,
    bevelOffset: big ? -0.012 : -0.004,
    bevelSegments: bevels,
    curveSegments: big ? 10 : 5,
  });
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const dx = (b.min.x + b.max.x) / 2;
  const dy = (b.min.y + b.max.y) / 2;
  g.translate(-dx, -dy, -(b.min.z + b.max.z) / 2);
  g.userData = { dx, dy };
  cache.set(key, g);
  return g;
}

export interface Placed {
  char: string;
  face: Face;
  /** Centre of the letter on the page, and its em size */
  x: number;
  y: number;
  em: number;
}

/** Set one line of type. With `fill` it is scaled to that width, otherwise `em` sets the size. */
export function setLine(
  face: Face,
  text: string,
  o: { fill?: number; em?: number; x: number; y: number; align?: "left" | "center"; track?: number; bevels: number },
): Placed[] {
  const track = o.track ?? -0.02;
  const total = [...text].reduce((s, c) => s + advance(face, c) + track, -track);
  const em = o.fill ? o.fill / total : o.em!;
  let x = o.align === "left" ? o.x : o.x - (total * em) / 2;
  const out: Placed[] = [];
  for (const char of text) {
    if (char !== " ") {
      const { dx, dy } = letter(face, char, o.bevels).userData;
      out.push({ char, face, x: x + dx * em, y: o.y + dy * em, em });
    }
    x += (advance(face, char) + track) * em;
  }
  return out;
}

export const widthOf = (face: Face, text: string, track = -0.02) =>
  [...text].reduce((s, c) => s + advance(face, c) + track, -track);

import { BoxGeometry, Color, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, type Texture, type WebGLRenderer } from "three";

export const COBALT = new Color(0.03, 0.14, 1);
export const FLAME = new Color(1, 0.1, 0.012);
export const GOLD = new Color(1, 0.5, 0.05);
export const EMERALD = new Color(0.02, 0.85, 0.32);
export const WHITE = new Color(1, 1, 1);

/** A dark photo studio with a few strip lights, for the chrome to reflect */
export function studio(renderer: WebGLRenderer, left: Color, right: Color, key = 1): Texture {
  const room = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const panel = (c: Color, power: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: c.clone().multiplyScalar(power) }));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    room.add(m);
  };
  panel(left, 7, -9, 1, 2, 0.2, 9, 5);
  panel(left, 2.6, -5, -6, -5, 8, 0.2, 3);
  panel(right, 6.5, 9, 0, 1, 0.2, 8, 4);
  panel(right, 2.2, 5, 5.5, -6, 7, 0.2, 2);
  // White: one soft box above, thin tubes for crisp edges
  panel(WHITE, 5 * key, 0, 8, 3, 10, 0.2, 2.2);
  panel(WHITE, 2.4 * key, -4.2, 1, 9, 0.5, 7, 0.1);
  panel(WHITE, 1.7 * key, 5.4, 0.5, 9, 0.22, 9, 0.1);
  panel(WHITE, 0.9 * key, 0, -7, 6, 12, 0.2, 1);
  // A wide card behind the camera with soft bands of light. Flat faces pick one
  // band up at a time, and the sheen slides across them as the studio turns.
  for (let i = 0; i < 30; i++) {
    const x = -11.6 + i * 0.8;
    const band = Math.pow(0.5 + 0.5 * Math.sin(x * 1.05 + 0.9), 2.2) * 0.95 + 0.035;
    for (let j = 0; j < 4; j++) panel(WHITE, band * (0.45 + j * 0.3) * key, x, -3.6 + j * 2.4, 10.5, 0.8, 2.4, 0.1);
  }
  const pmrem = new PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.012).texture;
  pmrem.dispose();
  room.traverse((o) => o instanceof Mesh && (o.material as MeshBasicMaterial).dispose());
  box.dispose();
  return map;
}

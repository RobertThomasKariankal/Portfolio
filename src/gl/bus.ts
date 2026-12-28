// What the page tells the 3D stage. No three.js in here, so the page can use it
// before the 3D code has loaded.

type Handler = (payload?: number | boolean) => void;
const handlers = new Map<string, Set<Handler>>();

export const on = (name: string, fn: Handler) => {
  if (!handlers.has(name)) handlers.set(name, new Set());
  handlers.get(name)!.add(fn);
  return () => void handlers.get(name)!.delete(fn);
};
export const emit = (name: string, payload?: number | boolean) => handlers.get(name)?.forEach((fn) => fn(payload));

export type SlotName = "lattice" | "rings" | "swarm" | "voice" | "hello";

export const view = {
  /** Scroll through the opening, 0 to 1 */
  opening: 0,
  /** Elements that mark where each 3D object goes */
  slots: new Map<SlotName, HTMLElement>(),
  /** White sections, which spill light into the dark ones */
  lit: new Set<HTMLElement>(),
};

import { useEffect, useRef } from "react";
import { type SlotName, view } from "@/gl/bus";

/** Marks where on the page a 3D object should appear */
const Slot = ({ name }: { name: SlotName }) => {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    view.slots.set(name, el.current!);
    return () => void view.slots.delete(name);
  }, [name]);
  return <div ref={el} className={`slot slot-${name}`} aria-hidden="true" />;
};

export default Slot;

import { type RefObject, useEffect, useRef } from "react";

/** Run something the first time an element is properly on screen */
export function useSeen(ref: RefObject<Element>, run: () => void, share = 0.45) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        latest.current();
      },
      { threshold: share },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, share]);
}

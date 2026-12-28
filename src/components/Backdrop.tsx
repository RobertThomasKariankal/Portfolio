import { useEffect, useRef } from "react";
import { prefersStill } from "@/lib/motion";

/** The 3D canvas behind the whole page. Loaded after the text, and skipped if the device can't draw it. */
const Backdrop = () => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stage: { dispose(): void } | undefined;
    let gone = false;
    const flat = () => document.documentElement.classList.add("flat");
    import("@/gl/stage")
      .then(({ Stage }) => {
        if (gone) return;
        stage = new Stage(canvas.current!, prefersStill(), () => canvas.current?.setAttribute("data-on", ""), flat);
      })
      .catch(flat);
    return () => {
      gone = true;
      stage?.dispose();
    };
  }, []);

  return <canvas ref={canvas} className="backdrop" aria-hidden="true" />;
};

export default Backdrop;

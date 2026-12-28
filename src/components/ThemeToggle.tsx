import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { prefersStill } from "@/lib/motion";

type WithTransition = Document & { startViewTransition?: (run: () => void) => { ready: Promise<void> } };

const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();

  const flip = () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const doc = document as WithTransition;
    if (!doc.startViewTransition || prefersStill()) return setTheme(next);
    // The new theme wipes in along a 45 degree edge
    doc
      .startViewTransition(() => {
        flushSync(() => setTheme(next));
        document.documentElement.classList.toggle("dark", next === "dark");
        document.documentElement.classList.toggle("light", next === "light");
      })
      .ready.then(() => {
        const reach = innerWidth + innerHeight;
        document.documentElement.animate(
          {
            clipPath: [
              `polygon(${innerWidth}px 0, ${innerWidth}px 0, ${innerWidth}px 0)`,
              `polygon(${innerWidth - reach}px 0, ${innerWidth}px 0, ${innerWidth}px ${reach}px)`,
            ],
          },
          { duration: 750, easing: "cubic-bezier(.65,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  };

  return (
    <button type="button" className="theme-toggle" onClick={flip} aria-label="Switch between light and dark">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
    </button>
  );
};

export default ThemeToggle;

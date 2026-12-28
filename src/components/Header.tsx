import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { gsap, prefersStill, useGSAP } from "@/lib/motion";
import Mark from "./Mark";
import ThemeToggle from "./ThemeToggle";

const links = [
  { label: "Work", href: "#work" },
  { label: "Skills", href: "#skills" },
  { label: "Experience", href: "#experience" },
  { label: "Certificates", href: "#certificates" },
  { label: "Contact", href: "#contact" },
];

const Header = () => {
  const bar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const lenis = useLenis();

  // The mark turns as the page scrolls, and the bar steps aside on the way down
  useGSAP(() => {
    if (!prefersStill()) {
      gsap.to(".header .mark", {
        rotate: 360,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.4 },
      });
    }
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      bar.current?.toggleAttribute("data-away", y > last && y > 200);
      bar.current?.toggleAttribute("data-solid", y > 40);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  });

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", key);
    return () => {
      lenis?.start();
      document.body.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [open, lenis]);

  return (
    <header ref={bar} className="header" data-open={open || undefined}>
      <div className="wrap header-row">
        <a href="#top" className="header-home" aria-label="Robert Thomas, back to top">
          <Mark />
        </a>
        <nav className="header-links" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="header-tools">
          <ThemeToggle />
          <button
            ref={menuButton}
            type="button"
            className="menu-button"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(!open)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav id="menu" className="menu" aria-label="Menu">
        {links.map((l, i) => (
          <a key={l.href} href={l.href} style={{ "--i": i } as React.CSSProperties} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
};

export default Header;

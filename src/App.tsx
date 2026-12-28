import { type ReactNode, useEffect, useState } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { ThemeProvider } from "./components/ThemeProvider";
import Certificates from "./components/Certificates";
import Contact from "./components/Contact";
import Experience from "./components/Experience";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Intro from "./components/Intro";
import Skills from "./components/Skills";
import Work from "./components/Work";
import { prefersStill, ScrollTrigger } from "./lib/motion";

const KeepInStep = () => {
  useLenis(ScrollTrigger.update);
  return null;
};

/** Smooth scrolling with a mouse. Touch screens keep their own scrolling. */
const Scroll = ({ children }: { children: ReactNode }) => {
  const [smooth] = useState(() => !prefersStill() && window.matchMedia("(pointer: fine)").matches);
  if (!smooth) return <>{children}</>;
  return (
    <ReactLenis root options={{ lerp: 0.11, anchors: true }}>
      <KeepInStep />
      {children}
    </ReactLenis>
  );
};

const App = () => {
  useEffect(() => {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem storageKey="vite-ui-theme">
      <Scroll>
        <a className="skip" href="#work">
          Skip to my work
        </a>
        <Header />
        <main>
          <Hero />
          <Intro />
          <Work />
          <Skills />
          <Experience />
          <Certificates />
          <Contact />
        </main>
        <footer className="footer">
          <div className="wrap">
            <p>© {new Date().getFullYear()} Robert Thomas</p>
            <a className="link" href="#top">
              Back to top
            </a>
          </div>
        </footer>
      </Scroll>
    </ThemeProvider>
  );
};

export default App;

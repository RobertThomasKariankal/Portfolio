import { type FormEvent, useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { cv, email, formEndpoint, github, linkedin } from "@/content";
import { prefersStill } from "@/lib/motion";
import { type Cell, StrokeField } from "@/lib/strokes";
import StretchText from "./StretchText";

/** A loose grid of strokes. The angle drifts across the field in four bands. */
function grid(cols: number, rows: number): Cell[] {
  const cells: Cell[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const swirl = Math.sin(c * 0.33) + Math.cos(r * 0.5 + c * 0.12);
      const weight = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(c * 0.21 - r * 0.37));
      cells.push({
        x: (c + 0.5) / cols,
        y: (r + 0.5) / rows,
        turn: ((Math.round(swirl * 1.5) % 4) + 4) % 4,
        dark: weight,
        light: weight,
      });
    }
  return cells;
}

type State = "idle" | "sending" | "sent" | "failed";

const Contact = () => {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<StrokeField>();
  const [state, setState] = useState<State>("idle");
  const [from, setFrom] = useState("");
  const [copied, setCopied] = useState(false);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const el = canvas.current!;
    const cell = innerWidth < 700 ? 24 : 30;
    const cols = Math.max(8, Math.round(el.clientWidth / cell));
    const rows = Math.max(4, Math.round(el.clientHeight / cell));
    const f = new StrokeField(el, grid(cols, rows), {
      pitch: 1 / cols,
      reach: innerWidth < 700 ? 110 : 190,
      origin: [0, 0.5],
      still: prefersStill(),
    });
    field.current = f;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      f.point(e.clientX - r.left, e.clientY - r.top);
    };
    const out = () => f.release();
    const host = root.current!;
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", out);
    host.addEventListener("pointercancel", out);
    return () => {
      f.destroy();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", out);
      host.removeEventListener("pointercancel", out);
    };
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => field.current?.readInks());
  }, [resolvedTheme]);

  const ripple = (el: HTMLElement, power: number) => {
    const c = canvas.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    field.current?.wave((r.left + r.width / 2 - c.left) / c.width, (r.top + r.height / 2 - c.top) / c.height, power);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState("sending");
    try {
      const res = await fetch(formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      setFrom(String(data.get("email")));
      setState("sent");
      form.reset();
      ripple(form, 2.4);
    } catch {
      setState("failed");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      location.href = `mailto:${email}`;
    }
  };

  return (
    <section ref={root} id="contact" className="contact" aria-labelledby="contact-title">
      <canvas ref={canvas} className="contact-field" aria-hidden="true" />
      <div className="wrap">
        <h2 id="contact-title" className="contact-title" aria-label="Write to me">
          <StretchText text="Write to me" />
        </h2>
        <div className="contact-grid">
          <div className="contact-ways">
            <p>Internships, junior roles or a question about any of these projects are all welcome.</p>
            <p className="contact-email">
              <a href={`mailto:${email}`}>{email}</a>
              <button type="button" onClick={copy}>
                {copied ? "Copied" : "Copy address"}
              </button>
            </p>
            <ul>
              <li>
                <a className="link" href={linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </li>
              <li>
                <a className="link" href={github} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              </li>
              <li>
                <a className="link" href={cv} download>
                  Download CV
                </a>
              </li>
            </ul>
          </div>
          <form className="contact-form" onSubmit={submit} onInput={(e) => ripple(e.target as HTMLElement, 0.35)}>
            <label>
              Your name
              <input name="name" required autoComplete="name" />
            </label>
            <label>
              Your email
              <input name="email" type="email" required autoComplete="email" inputMode="email" />
            </label>
            <label>
              Message
              <textarea name="message" required rows={4} />
            </label>
            <button type="submit" className="button" disabled={state === "sending"}>
              {state === "sending" ? "Sending" : "Send message"}
            </button>
            <p className="contact-status" role="status">
              {state === "sent" && `Message sent. I'll reply to ${from}.`}
              {state === "failed" && `That didn't send. Check your connection and try again, or email ${email}.`}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
};

export default Contact;

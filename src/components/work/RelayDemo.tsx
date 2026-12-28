import { type FormEvent, useEffect, useRef, useState } from "react";
import { emit } from "@/gl/bus";
import { prefersStill } from "@/lib/motion";
import { canEncrypt, Ratchet, toBase64 } from "@/lib/ratchet";
import { useSeen } from "@/lib/use-seen";

interface Sent {
  id: number;
  text: string;
  cipher: string;
}

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789+/";
const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

/** Starts as the message, then scrambles letter by letter into the ciphertext */
const Scramble = ({ from, to }: { from: string; to: string }) => {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (prefersStill()) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = (t - t0) / 900;
      let out = "";
      for (let i = 0; i < to.length; i++) {
        const at = (i / to.length) * 0.55;
        if (p > at + 0.42) out += to[i];
        else if (p > at || i >= from.length) out += p > at - 0.1 ? pick() : "";
        else out += from[i];
      }
      if (el.current) el.current.textContent = out;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to]);
  return <span ref={el}>{to}</span>;
};

const RelayDemo = () => {
  const root = useRef<HTMLDivElement>(null);
  const ratchet = useRef<Ratchet>();
  const [sent, setSent] = useState<Sent[]>([]);
  const [draft, setDraft] = useState("");
  const able = canEncrypt();

  const send = async (text: string) => {
    ratchet.current ??= new Ratchet();
    const { iv, data } = await ratchet.current.seal(text);
    const joined = new Uint8Array(iv.length + data.length);
    joined.set(iv);
    joined.set(data, iv.length);
    const id = ratchet.current.count;
    emit("relay");
    setSent((s) => [...s.slice(-2), { id, text, cipher: toBase64(joined) }]);
  };

  useSeen(root, () => able && sent.length === 0 && send("Are we still on for 6?"));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    send(text);
  };

  const count = sent.length ? sent[sent.length - 1].id : 0;

  return (
    <div ref={root} className="relay">
      <div className="relay-panes">
        <div className="relay-pane">
          <h4>What your friend reads</h4>
          <ul className="relay-chat" aria-live="polite">
            {sent.map((m) => (
              <li key={m.id}>{m.text}</li>
            ))}
          </ul>
        </div>
        <div className="relay-pane relay-server">
          <h4>What the server sees</h4>
          <ul>
            {sent.map((m) => (
              <li key={m.id}>
                <Scramble from={m.text} to={m.cipher} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {able ? (
        <form className="relay-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="relay-text">
            Type a message to encrypt
          </label>
          <input
            id="relay-text"
            value={draft}
            maxLength={60}
            autoComplete="off"
            placeholder="Type a message"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="button">
            Encrypt
          </button>
        </form>
      ) : (
        <p>Your browser can't encrypt on this connection. Open the site over https to try it.</p>
      )}
      <div className="relay-key">
        <svg viewBox="-50 -50 100 100" aria-hidden="true" style={{ transform: `rotate(${count * 30}deg)` }}>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 -46V-24" transform={`rotate(${i * 30})`} className={i === (12 - (count % 12)) % 12 ? "on" : ""} />
          ))}
        </svg>
        <p>
          <strong>Key {count || 1}.</strong> The wheel turns after every message, so each one gets its own key. This is real
          AES-256-GCM running in your browser. The Kyber step is left out here, so the first key is random.
        </p>
      </div>
    </div>
  );
};

export default RelayDemo;

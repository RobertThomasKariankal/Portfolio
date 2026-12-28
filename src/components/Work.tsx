import { github, otherWork } from "@/content";
import AegisDemo from "./work/AegisDemo";
import GrammaiDemo from "./work/GrammaiDemo";
import KeyDemo from "./work/KeyDemo";
import RelayDemo from "./work/RelayDemo";
import Stage from "./work/Stage";

const Work = () => (
  <section id="work" className="work" aria-labelledby="work-title">
    <div className="wrap work-head">
      <h2 id="work-title">Four things I've built, with a piece of each to try</h2>
    </div>

    <Stage
      id="relayboy"
      title="RelayBoy"
      tone="green"
      lean="left"
      built="React, TypeScript, Node.js, WebSocket, Supabase, Redis"
      href={`${github}/Relayboy`}
      linkText="RelayBoy on GitHub"
      demo={<RelayDemo />}
    >
      <p>
        A private chat app made for the day quantum computers can break today's keys. Two people agree on a secret with
        Kyber, a post-quantum method. After that, every message is locked with a fresh AES-256-GCM key.
      </p>
    </Stage>

    <Stage
      id="quantum"
      title="Quantum keys"
      tone="pink"
      lean="right"
      built="Python, Qiskit"
      href={`${github}/Quantum-Enhance-Secure-Communication-System`}
      linkText="Quantum keys on GitHub"
      demo={<KeyDemo />}
    >
      <p>
        BB84 is a way for two people to agree on a key using single photons, each turned to one of four angles. Anyone who
        listens in has to guess the angle, and wrong guesses leave errors behind. I simulated it in Qiskit, along with the
        quantum random number generator that feeds it.
      </p>
    </Stage>

    <Stage
      id="aegis"
      title="Aegis"
      tone="mint"
      lean="left"
      built="Python, Flask, JavaScript"
      href="https://github.com/richujoseph/Aegis"
      linkText="Aegis on GitHub"
      demo={<AegisDemo />}
    >
      <p>
        A comment checker for people who post videos. It finds bot floods, harassment and piracy links, rates how serious
        they are and writes a report. My team built it at CINEHACK AI, a national hackathon at FISAT in 2025.
      </p>
    </Stage>

    <Stage
      id="grammai"
      title="Grammai"
      tone="plain"
      lean="right"
      built="Python, Flask, JavaScript, Groq, Murf"
      href={`${github}/Grammai`}
      linkText="Grammai on GitHub"
      demo={<GrammaiDemo />}
    >
      <p>
        A voice assistant for practising English. You talk, it replies out loud and helps you fix your grammar as you go.
        Still in progress.
      </p>
    </Stage>

    <div className="wrap other">
      <h3>Also on GitHub</h3>
      <ul className="rows">
        {otherWork.map((o) => (
          <li key={o.name}>
            <a href={o.href} target="_blank" rel="noopener noreferrer">
              <strong>{o.name}</strong>
              <span>{o.detail}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default Work;

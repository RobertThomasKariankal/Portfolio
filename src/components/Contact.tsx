import { type FormEvent, useState } from "react";
import { cv, email, formEndpoint, github, linkedin } from "@/content";
import Slot from "./Slot";

type State = "idle" | "sending" | "sent" | "failed";

const Contact = () => {
  const [state, setState] = useState<State>("idle");
  const [from, setFrom] = useState("");
  const [copied, setCopied] = useState(false);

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
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <h2 id="contact-title" className="flat-hello">
          Say hello
        </h2>
        <Slot name="hello" />
        <div className="contact-grid">
          <div>
            <p className="contact-line">Internships, junior roles, or a question about anything here.</p>
            <p className="contact-email">
              <a href={`mailto:${email}`}>{email}</a>
              <button type="button" className="link" onClick={copy}>
                {copied ? "Copied" : "Copy address"}
              </button>
            </p>
            <ul className="contact-links">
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
          <form className="console contact-form" onSubmit={submit}>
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

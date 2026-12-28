import { useRef, useState } from "react";
import { type SkillFilter, skillFilters, skills } from "@/content";

const Skills = () => {
  const [on, setOn] = useState<SkillFilter | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const lit = on ? skills.filter((s) => s.used.includes(on)).length : skills.length;

  return (
    <section id="skills" className="skills" aria-labelledby="skills-title">
      <div className="wrap">
        <h2 id="skills-title">What I work with</h2>
        <p className="skills-hint">Pick a project to see what went into it.</p>
        <div className="skills-filter" role="group" aria-label="Show skills used in">
          {skillFilters.map((f) => (
            <button key={f.id} type="button" aria-pressed={on === f.id} onClick={() => setOn(on === f.id ? null : f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <ul ref={list} className="skills-list" data-filtered={on || undefined}>
          {skills.map((s, i) => (
            <li
              key={s.name}
              data-off={on && !s.used.includes(on) ? "" : undefined}
              style={{ "--i": i } as React.CSSProperties}
            >
              {s.name}
            </li>
          ))}
        </ul>
        <p className="sr-only" aria-live="polite">
          {on ? `${lit} skills highlighted` : ""}
        </p>
      </div>
    </section>
  );
};

export default Skills;

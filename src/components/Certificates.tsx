import { certificates } from "@/content";

const Certificates = () => (
  <section id="certificates" className="certificates" aria-labelledby="certificates-title">
    <div className="wrap">
      <h2 id="certificates-title">Certificates</h2>
      <ul className="rows rows-year">
        {certificates.map((c) => {
          const inside = (
            <>
              <span className="rows-when">{c.year}</span>
              <strong>{c.name}</strong>
              <span>
                {c.from}
                {c.href && <em>See certificate</em>}
              </span>
            </>
          );
          return (
            <li key={c.name}>
              {c.href ? (
                <a href={c.href} target="_blank" rel="noopener noreferrer">
                  {inside}
                </a>
              ) : (
                <div>{inside}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

export default Certificates;

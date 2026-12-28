/** The four BB84 angles laid over each other. */
const Mark = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={`mark ${className}`} aria-hidden="true">
    <g strokeWidth="5" fill="none">
      <path className="a" d="M20 3v34M3 20h34" />
      <path className="b" d="M8 8l24 24M32 8L8 32" />
    </g>
  </svg>
);

export default Mark;

/** Mutually exclusive buttons for preview switches and filters. */
export default function Selection({ label, options, value, choose }) {
  return <div className="lab-choices" role="group" aria-label={label}>
    {options.map(option => <button key={option} aria-pressed={option === value}
      onClick={() => choose(option)}>{option}</button>)}
  </div>;
}

interface Props {
  label: string
  hint?: string
  checked: boolean
  onChange: (on: boolean) => void
}

/** A labelled on/off switch row. */
export function Toggle({ label, hint, checked, onChange }: Props) {
  return (
    <label className="toggle">
      <span className="toggle-text">
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden />
    </label>
  )
}

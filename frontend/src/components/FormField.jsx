import { CHOICES, FIELDS } from '../constants/fields'

/** One input of the student form: a number box or a dropdown, plus hint/error. */
export default function FormField({ name, value, missing, error, onChange, onMissingChange }) {
  const spec = FIELDS[name]
  const id = `field-${name}`
  const disabled = spec.optional && missing

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        {spec.label}
        {spec.optional && <span className="optional-tag">optional</span>}
      </label>

      {spec.type === 'select' ? (
        <select id={id} value={value} onChange={(e) => onChange(name, e.target.value)}>
          <option value="">Select…</option>
          {CHOICES[name].map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <div className={`input-wrap ${disabled ? 'disabled' : ''}`}>
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={spec.min}
            max={spec.max}
            step={spec.step}
            placeholder={disabled ? 'Not available' : spec.placeholder}
            value={disabled ? '' : value}
            disabled={disabled}
            onChange={(e) => onChange(name, e.target.value)}
          />
          <span className="input-suffix">{spec.suffix || `${spec.min} – ${spec.max}`}</span>
        </div>
      )}

      {spec.optional && (
        <label className="checkbox">
          <input type="checkbox" checked={missing} onChange={(e) => onMissingChange(name, e.target.checked)} />
          {spec.missingLabel}
        </label>
      )}

      {error ? <p className="field-error">{error}</p> : spec.hint && <p className="field-hint">{spec.hint}</p>}
    </div>
  )
}

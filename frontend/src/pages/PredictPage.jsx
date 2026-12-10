import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { predict } from '../api/predictionApi'
import Alert from '../components/Alert'
import FormField from '../components/FormField'
import { EMPTY_FORM, EMPTY_MISSING, EXAMPLES, SECTIONS } from '../constants/fields'
import { buildPayload } from '../utils/studentForm'

export default function PredictPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // Coming back from the result page with "Edit inputs" keeps the previous values.
  const [form, setForm] = useState(location.state?.form ?? EMPTY_FORM)
  const [missing, setMissing] = useState(location.state?.missing ?? EMPTY_MISSING)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const clearError = (name) => setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e))

  const handleChange = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }))
    clearError(name)
  }

  const handleMissing = (name, checked) => {
    setMissing((m) => ({ ...m, [name]: checked }))
    clearError(name)
  }

  const loadExample = (key) => {
    setForm({ ...EXAMPLES[key].form })
    setMissing({ ...EXAMPLES[key].missing })
    setErrors({})
    setServerError('')
  }

  const reset = () => {
    setForm(EMPTY_FORM)
    setMissing(EMPTY_MISSING)
    setErrors({})
    setServerError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    const { errors: found, payload } = buildPayload(form, missing)
    if (Object.keys(found).length) {
      setErrors(found)
      document.getElementById(`field-${Object.keys(found)[0]}`)?.focus()
      return
    }

    setLoading(true)
    try {
      const result = await predict(payload)
      navigate('/result', { state: { input: payload, result, form, missing } })
    } catch (err) {
      setServerError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">Neural network · Student success</span>
          <h1>Will this student persist through first year?</h1>
          <p>
            Enter a student's grades, program and background. Our neural network estimates the probability that they
            stay through their first year, so advisors can reach out to at-risk students early.
          </p>
        </div>
        <div className="hero-examples">
          <span>Try an example</span>
          <button type="button" className="btn btn-ghost" onClick={() => loadExample('strong')}>
            🎓 {EXAMPLES.strong.name}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => loadExample('atRisk')}>
            ⚠️ {EXAMPLES.atRisk.name}
          </button>
        </div>
      </section>

      {serverError && (
        <Alert onClose={() => setServerError('')}>
          <strong>Prediction failed.</strong> {serverError}
        </Alert>
      )}

      <form className="student-form" onSubmit={handleSubmit} noValidate>
        {SECTIONS.map((section, i) => (
          <fieldset key={section.title} className="card form-section">
            <legend>
              <span className="step">{i + 1}</span>
              <span>
                <strong>{section.title}</strong>
                <small>{section.description}</small>
              </span>
            </legend>
            <div className="field-grid">
              {section.fields.map((name) => (
                <FormField
                  key={name}
                  name={name}
                  value={form[name]}
                  missing={!!missing[name]}
                  error={errors[name]}
                  onChange={handleChange}
                  onMissingChange={handleMissing}
                />
              ))}
            </div>
          </fieldset>
        ))}

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={reset} disabled={loading}>
            Clear form
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" /> Predicting…
              </>
            ) : (
              'Predict persistence →'
            )}
          </button>
        </div>
      </form>
    </>
  )
}

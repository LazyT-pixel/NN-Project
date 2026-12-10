import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import ProbabilityMeter from '../components/ProbabilityMeter'
import { SECTIONS, FIELDS, displayValue } from '../constants/fields'

function confidenceText(probability) {
  const distance = Math.abs(probability - 0.5)
  if (distance >= 0.35) return 'High confidence'
  if (distance >= 0.15) return 'Moderate confidence'
  return 'Low confidence — borderline case'
}

export default function ResultPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const data = location.state

  // Opened directly (no prediction yet): go back to the form.
  if (!data?.result) return <Navigate to="/" replace />

  const { input, result, form, missing } = data
  const persists = result.prediction === 1
  const pct = (result.probability * 100).toFixed(1)

  return (
    <div className="result-page">
      <section className={`card result-card ${persists ? 'is-good' : 'is-bad'}`}>
        <div className="result-icon" aria-hidden="true">
          {persists ? '✓' : '!'}
        </div>
        <div className="result-main">
          <span className="eyebrow">Prediction {result.id ? `#${result.id}` : ''}</span>
          <h1>{result.label}</h1>
          <p className="result-lead">
            The model estimates a <strong>{pct}%</strong> probability that this student persists through first year.
            <span className="confidence">{confidenceText(result.probability)}</span>
          </p>
          <ProbabilityMeter probability={result.probability} />
          <p className="result-advice">
            {persists
              ? 'No immediate action needed. Keep monitoring grades in the next term.'
              : 'Consider reaching out: academic advising, tutoring or financial-aid support can help this student stay.'}
          </p>
        </div>
      </section>

      {input.second_term_gpa === null && (
        <div className="alert alert-info">
          Second term GPA was left blank. In the training data almost every student without a second term GPA left the
          college, so the model leans strongly towards <strong>At risk</strong>.
        </div>
      )}

      <section className="card">
        <h2 className="card-title">Student details sent to the model</h2>
        <div className="summary-grid">
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <h3>{section.title}</h3>
              <dl>
                {section.fields.map((name) => (
                  <div key={name} className="summary-row">
                    <dt>{FIELDS[name].label}</dt>
                    <dd>{displayValue(name, input[name])}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/', { state: { form, missing } })}>
          ← Edit inputs
        </button>
        <Link to="/admin" className="btn btn-secondary">
          View all predictions
        </Link>
        <Link to="/" className="btn btn-primary">
          New prediction
        </Link>
      </div>
    </div>
  )
}

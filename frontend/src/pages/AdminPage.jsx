import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { deletePrediction, getPredictions } from '../api/predictionApi'
import Alert from '../components/Alert'
import StatCard from '../components/StatCard'
import { FIELD_ORDER, FIELDS, displayValue } from '../constants/fields'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'risk', label: 'At risk' },
  { key: 'persist', label: 'Likely to persist' },
]

function formatDate(value) {
  if (!value) return '—'
  // SQLite datetime('now') is UTC without a timezone marker.
  const d = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
}

function toCsv(rows) {
  const cols = ['id', 'created_at', ...FIELD_ORDER, 'prediction', 'label', 'probability']
  const escape = (v) => (v === null || v === undefined ? '' : `"${String(v).replace(/"/g, '""')}"`)
  return [cols.join(','), ...rows.map((r) => cols.map((c) => escape(r[c])).join(','))].join('\n')
}

export default function AdminPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setRows(await getPredictions())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => {
    const total = rows.length
    const atRisk = rows.filter((r) => r.prediction === 0).length
    const avg = total ? rows.reduce((s, r) => s + r.probability, 0) / total : 0
    return { total, atRisk, persist: total - atRisk, avg }
  }, [rows])

  const visible = rows.filter((r) => filter === 'all' || (filter === 'risk' ? r.prediction === 0 : r.prediction === 1))

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete prediction #${id}? This cannot be undone.`)) return
    setDeleting(id)
    try {
      await deletePrediction(id)
      setRows((rs) => rs.filter((r) => r.id !== id))
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(null)
    }
  }

  const exportCsv = () => {
    const blob = new Blob([toCsv(visible)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'predictions.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">Administrator</span>
          <h1>Saved predictions</h1>
          <p>Every prediction made through the app is stored in the database.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={!visible.length}>
            Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={load} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && <Alert onClose={() => setError('')}>{error}</Alert>}

      <div className="stats-grid">
        <StatCard label="Total predictions" value={stats.total} />
        <StatCard
          label="At risk"
          value={stats.atRisk}
          sub={stats.total ? `${Math.round((stats.atRisk / stats.total) * 100)}% of students` : ' '}
          tone="bad"
        />
        <StatCard
          label="Likely to persist"
          value={stats.persist}
          sub={stats.total ? `${Math.round((stats.persist / stats.total) * 100)}% of students` : ' '}
          tone="good"
        />
        <StatCard label="Avg. persistence probability" value={`${(stats.avg * 100).toFixed(1)}%`} />
      </div>

      <section className="card table-card">
        <div className="table-toolbar">
          <div className="segmented">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={filter === f.key ? 'active' : ''}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="muted">
            Showing {visible.length} of {rows.length}
          </span>
        </div>

        {loading && !rows.length ? (
          <div className="empty">
            <span className="spinner dark" /> Loading predictions…
          </div>
        ) : !visible.length ? (
          <div className="empty">{error && !rows.length ? 'Could not load predictions.' : rows.length ? 'No predictions match this filter.' : 'No predictions yet. Make one on the Predict page.'}</div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Date</th>
                  <th>Result</th>
                  <th>Probability</th>
                  <th>1st GPA</th>
                  <th>2nd GPA</th>
                  <th>Funding</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <Fragment key={r.id}>
                    <tr className={expanded === r.id ? 'expanded' : ''}>
                      <td className="mono">{r.id}</td>
                      <td>{formatDate(r.created_at)}</td>
                      <td>
                        <span className={`badge ${r.prediction === 1 ? 'badge-good' : 'badge-bad'}`}>{r.label}</span>
                      </td>
                      <td>
                        <div className="mini-meter">
                          <div style={{ width: `${r.probability * 100}%` }} className={r.prediction === 1 ? 'good' : 'bad'} />
                        </div>
                        <span className="mono">{(r.probability * 100).toFixed(1)}%</span>
                      </td>
                      <td className="mono">{displayValue('first_term_gpa', r.first_term_gpa)}</td>
                      <td className="mono">{displayValue('second_term_gpa', r.second_term_gpa)}</td>
                      <td>{displayValue('funding', r.funding)}</td>
                      <td className="row-actions">
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                        >
                          {expanded === r.id ? 'Hide' : 'Details'}
                        </button>
                        <button
                          type="button"
                          className="btn-link danger"
                          onClick={() => handleDelete(r.id)}
                          disabled={deleting === r.id}
                        >
                          {deleting === r.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                    {expanded === r.id && (
                      <tr className="details-row">
                        <td colSpan={8}>
                          <dl className="details-grid">
                            {FIELD_ORDER.map((name) => (
                              <div key={name}>
                                <dt>{FIELDS[name].label}</dt>
                                <dd>{displayValue(name, r[name])}</dd>
                              </div>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

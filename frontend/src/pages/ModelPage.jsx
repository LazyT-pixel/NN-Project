import { Fragment } from 'react'
import StatCard from '../components/StatCard'
import { MODEL_INFO } from '../constants/modelInfo'

const pct = (x) => `${(x * 100).toFixed(1)}%`

export default function ModelPage() {
  const { architecture, training, test, confusionMatrix: cm, withoutSecondTerm, tuning } = MODEL_INFO
  const maxCell = Math.max(...cm.flat())

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">How it works</span>
          <h1>About the model</h1>
          <p>
            A feed-forward neural network built with TensorFlow / Keras, trained on historical student records to
            predict first-year persistence.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Test accuracy" value={pct(test.accuracy)} sub={`Baseline (always "persists"): ${pct(test.baseline)}`} tone="good" />
        <StatCard label="ROC AUC" value={test.auc.toFixed(2)} sub="1.0 = perfect ranking" />
        <StatCard label="F1 · at-risk class" value={test.f1AtRisk.toFixed(2)} sub="Used to pick the best model" />
        <StatCard label="Test students" value={test.testSize} sub="Never seen during training" />
      </div>

      <div className="two-col">
        <section className="card">
          <h2 className="card-title">Network architecture</h2>
          <ol className="layers">
            {architecture.map((l, i) => (
              <li key={i}>
                <span className="layer-name">{l.layer}</span>
                <span>{l.detail}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card">
          <h2 className="card-title">Confusion matrix (test set)</h2>
          <div className="cm">
            <span />
            <span className="cm-head">Pred. at risk</span>
            <span className="cm-head">Pred. persists</span>
            {['Actual at risk', 'Actual persists'].map((rowLabel, r) => (
              <Fragment key={rowLabel}>
                <span className="cm-head left">{rowLabel}</span>
                {cm[r].map((v, c) => (
                  <span
                    key={c}
                    className={`cm-cell ${r === c ? 'correct' : 'wrong'}`}
                    style={{ '--alpha': 0.15 + 0.75 * (v / maxCell) }}
                  >
                    {v}
                  </span>
                ))}
              </Fragment>
            ))}
          </div>
          <p className="muted small">
            Caught {cm[0][0]} of {cm[0][0] + cm[0][1]} at-risk students (recall{' '}
            {pct(cm[0][0] / (cm[0][0] + cm[0][1]))}).
          </p>
        </section>
      </div>

      <div className="two-col">
        <section className="card">
          <h2 className="card-title">Training</h2>
          <ul className="checklist">
            {training.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="alert alert-info">
            Without the second term GPA the model drops to {pct(withoutSecondTerm.accuracy)} accuracy (AUC{' '}
            {withoutSecondTerm.auc.toFixed(2)}): most of the predictive power comes from second-term results.
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Hyperparameter tuning (validation set)</h2>
          <div className="table-scroll">
            <table className="compact">
              <thead>
                <tr>
                  <th>Units</th>
                  <th>Dropout</th>
                  <th>LR</th>
                  <th>Accuracy</th>
                  <th>F1 at-risk</th>
                </tr>
              </thead>
              <tbody>
                {tuning.map((t, i) => (
                  <tr key={i} className={t.best ? 'best-row' : ''}>
                    <td>{t.units}</td>
                    <td>{t.dropout}</td>
                    <td>{t.lr}</td>
                    <td>{pct(t.accuracy)}</td>
                    <td>
                      {t.f1AtRisk.toFixed(3)} {t.best && <span className="badge badge-good">best</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  )
}

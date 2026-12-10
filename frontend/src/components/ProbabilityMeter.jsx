/** Horizontal bar: 0% (at risk) to 100% (likely to persist), with the 50% threshold marked. */
export default function ProbabilityMeter({ probability }) {
  const pct = Math.round(probability * 1000) / 10
  return (
    <div className="meter">
      <div className="meter-track">
        <div className={`meter-fill ${probability >= 0.5 ? 'good' : 'bad'}`} style={{ width: `${pct}%` }} />
        <div className="meter-threshold" title="Decision threshold (50%)" />
      </div>
      <div className="meter-scale">
        <span>0% · At risk</span>
        <span>50%</span>
        <span>100% · Persists</span>
      </div>
    </div>
  )
}

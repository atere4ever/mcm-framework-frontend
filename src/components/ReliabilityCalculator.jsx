import { useState } from 'react';
import { useApi, number, percent } from '../api';
import Status from './Status';

const PARTS = [
  ['electricity', 'Electricity access', 40, (i) => `${i.electricity}% of households`],
  ['gdp', 'Income per person', 25, (i) => `US$${number(i.gdp_pc)}`],
  ['urban', 'Urban share', 20, (i) => `${i.urban}% of people`],
  ['distance', 'Distance to Abuja', 15, (i) => `${number(i.distance_km)} km`],
];

const ReliabilityCalculator = () => {
  const { data, error } = useApi('/api/states');
  const [name, setName] = useState('Lagos');
  if (!data) return <Status error={error} />;
  const r = data.states.find((s) => s.state === name) || data.states[0];

  return (
    <div className="country-assessment">
      <h2>Cold chain reliability by state</h2>
      <div className="assessment-controls">
        <label htmlFor="state">State</label>
        <select id="state" className="country-select" value={r.state} onChange={(e) => setName(e.target.value)}>
          {data.states.map((s) => <option key={s.state}>{s.state}</option>)}
        </select>
      </div>

      <div className="assessment-results">
        <div className="results-grid">
          <div className="result-card">
            <h4>Reliability score</h4>
            <div className="score-percentage">{Math.round(r.reliability_score * 100)} / 100</div>
            {r.floor_applied && <div className="score-display">Raised to the minimum score of 20</div>}
          </div>
          <div className="result-card">
            <h4>Expected wastage</h4>
            <div className="score-percentage">{percent(r.expected_wastage)}</div>
          </div>
          <div className="result-card">
            <h4>Doses to send for every 100 used</h4>
            <div className="score-percentage">{r.doses_to_send_per_100_used}</div>
          </div>
        </div>

        <h3 className="section-title">What makes up the score</h3>
        {PARTS.map(([key, label, max, show]) => {
          const points = r.components[`${key}_contribution`] * 100;
          return (
            <div className="part" key={key}>
              <div className="part-label"><strong>{label}</strong><span>{show(r.inputs)}</span></div>
              <div className="track"><div style={{ width: `${(points / max) * 100}%` }} /></div>
              <div className="part-points">{points.toFixed(0)} of {max}</div>
            </div>
          );
        })}
        <p className="note">State figures are published. The weights and the 5% to 40% wastage range are
          assumptions, so use the scores to compare states, not as measured performance.</p>
      </div>
    </div>
  );
};

export default ReliabilityCalculator;

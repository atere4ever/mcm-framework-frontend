import { useState } from 'react';
import { useApi, number, percent } from '../api';
import Status from './Status';

const PARTS = [
  ['electricity', 'Electricity access', 40, (i) => `${i.electricity}% of households`],
  ['gdp', 'Income per person', 25, (i) => `US$${number(i.gdp_pc)}`],
  ['urban', 'Urban share', 20, (i) => `${i.urban}% of people`],
  ['distance', 'Distance to Abuja', 15, (i) => `${number(i.distance_km)} km`],
];

const Wastage = () => {
  const { data, error } = useApi('/api/states');
  const [name, setName] = useState('Lagos');
  if (!data?.states?.[0]?.wastage) return <Status error={error || data} />;
  const r = data.states.find((s) => s.state === name) || data.states[0];
  const w = r.wastage;

  return (
    <div className="country-assessment">
      <h2>Vaccine wastage by state</h2>
      <div className="assessment-controls">
        <label htmlFor="state">State</label>
        <select id="state" className="country-select" value={r.state} onChange={(e) => setName(e.target.value)}>
          {data.states.map((s) => <option key={s.state}>{s.state}</option>)}
        </select>
      </div>

      <div className="assessment-results">
        <div className="results-grid">
          <div className="result-card">
            <h4>Average measured wastage</h4>
            <div className="score-percentage">{percent(w.value)}</div>
            <div className="score-display">{percent(w.low)} to {percent(w.high)} across three vaccines</div>
          </div>
          <div className="result-card">
            <h4>Doses to send for every 100 used</h4>
            <div className="score-percentage">{w.doses_to_send_per_100_used}</div>
          </div>
        </div>

        <h3 className="section-title">Measured wastage by vaccine</h3>
        {w.by_vaccine.map((v) => (
          <div className="part" key={v.vaccine}>
            <div className="part-label"><strong>{v.vaccine}</strong></div>
            <div className="track"><div style={{ width: `${v.rate * 100}%` }} /></div>
            <div className="part-points">{percent(v.rate)}</div>
          </div>
        ))}
        <p className="note">Doses left over in opened vials, measured in 2019 across 576 Nigerian health facilities
          (<a href={w.link}>{w.source}</a>). These are childhood vaccines in 10-dose vials, the closest match
          found for the Oxford-AstraZeneca vaccine.</p>

        <h3 className="section-title">Background: infrastructure score, {Math.round(r.reliability_score * 100)} out of 100</h3>
        <p className="lead">This score no longer sets the wastage. The 2019 study did not find cold chain gaps to be a
          key cause of it. Clinics that vaccinated fewer children per session wasted more.</p>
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
        <p className="note">State figures are published. The weights are assumptions.
          {r.floor_applied && ' This state’s total is raised to the minimum score of 20.'}</p>
      </div>
    </div>
  );
};

export default Wastage;

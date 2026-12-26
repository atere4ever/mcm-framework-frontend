import { useState } from 'react';
import { useApi, number, percent } from '../api';
import Status from './Status';

const million = (n) => `${n / 1e6} million`;

// Straight line between the two nearest simulated points
const between = (points, x) => {
  const i = Math.max(1, points.findIndex((p) => p.first_dose_protection >= x - 1e-9));
  const [a, b] = [points[i - 1], points[i]];
  const w = (x - a.first_dose_protection) / (b.first_dose_protection - a.first_dose_protection);
  const mix = (k) => a[k] + w * (b[k] - a[k]);
  return { averted: mix('averted'), low: mix('low'), high: mix('high') };
};

const Range = ({ label, value, max, best }) => (
  <div className={`range ${best ? 'best' : ''}`}>
    <div className="range-label"><strong>{label}</strong>
      <span>{number(value.averted)} deaths averted <small>({number(value.low)} to {number(value.high)})</small></span></div>
    <div className="track tall">
      <div style={{ width: `${(value.averted / max) * 100}%` }} />
      <i style={{ left: `${(value.low / max) * 100}%`, width: `${((value.high - value.low) / max) * 100}%` }} />
    </div>
  </div>
);

const HowMany = ({ scenarios }) => {
  const [supply, setSupply] = useState(scenarios[0].supply);
  const [tau, setTau] = useState(77);
  const s = scenarios.find((x) => x.supply === supply);
  const x = tau / 100;
  const one = between(s.one_dose, x);
  const two = between(s.two_doses, x);
  const b = s.break_even;
  const close = x >= b.low && x <= b.high;
  const oneWins = x > b.value;
  const max = Math.max(...s.one_dose.map((p) => p.high));

  return (
    <section className="panel">
      <h3>1. How many doses each?</h3>
      <div className="planner-controls">
        <fieldset>
          <legend>Doses available nationally</legend>
          {scenarios.map((o) => (
            <button key={o.supply} type="button" aria-pressed={o.supply === supply}
                    className={o.supply === supply ? 'choice active' : 'choice'}
                    onClick={() => setSupply(o.supply)}>{million(o.supply)}</button>
          ))}
        </fieldset>
        <label className="slider">
          <span>A first dose gives <strong>{tau}%</strong> of the protection of two</span>
          <input type="range" min="30" max="90" step="1" value={tau} onChange={(e) => setTau(+e.target.value)} />
        </label>
      </div>

      <div className={`verdict ${close ? 'close' : ''}`} aria-live="polite">
        <strong>{close ? 'Too close to call' : oneWins ? 'One dose each does better' : 'Two doses each does better'}</strong>
        <span>The break-even point at {million(supply)} doses is {percent(b.value)}
          {' '}(95% interval {percent(b.low)} to {percent(b.high)}).</span>
      </div>
      <Range label="One dose each" value={one} max={max} best={!close && oneWins} />
      <Range label="Two doses each" value={two} max={max} best={!close && !oneWins} />
      <p className="note">Doses are shared by population, oldest people first. For the Oxford-AstraZeneca vaccine,
        one dose gave about 77% of the protection of two against hospital admission with Delta, and 88% with
        Alpha. Values between simulated points are read off a straight line. Dark lines show 95% intervals.</p>
    </section>
  );
};

const LIMIT = 12;
const at = (v) => `${((v + LIMIT) / (2 * LIMIT)) * 100}%`;
const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`;

const Where = ({ tests, plans, goTo }) => {
  const [supply, setSupply] = useState(3000000);
  const supplies = [...new Set(plans.map((p) => p.supply))];
  const shown = plans.filter((p) => p.supply === supply);
  const states = Object.keys(shown[0].doses_sent);

  return (
    <section className="panel">
      <h3>2. Where should they go?</h3>
      <p className="lead">It depends on how well you know where the virus is spreading. At 1 million doses, choosing
        between states averted <strong>15% to 36% more deaths</strong> when the plan had the right map, and
        {' '}<strong>up to 32% fewer</strong> when it had the wrong one.</p>
      <button type="button" className="choice" onClick={() => goTo('map')}>Try it: what if the map is wrong?</button>

      <h4>If every state were the same</h4>
      <p className="lead">These earlier tests gave all eight states the same ages, household size and spread. The
        simulation then found no clear gain from choosing between them.</p>
      <div className="legend">
        <span><span className="dot predicted" /> Optimiser’s prediction</span>
        <span><span className="dot simulated" /> Simulation, with 95% interval</span>
      </div>
      {tests.map((t) => (
        <div className="test" key={t.id}>
          <div className="test-label"><strong>{t.label}</strong>
            <span>Against {t.compared_with}: predicted {signed(t.predicted)}, simulated {signed(t.simulated)}
              {' '}({signed(t.low)} to {signed(t.high)})</span></div>
          <div className="axis" role="img" aria-label={`Predicted ${signed(t.predicted)}, simulated ${signed(t.simulated)}`}>
            <b />
            <i style={{ left: at(t.low), width: `${((t.high - t.low) / (2 * LIMIT)) * 100}%` }} />
            <span className="dot simulated" style={{ left: at(t.simulated) }} />
            <span className="dot predicted" style={{ left: at(t.predicted) }} />
          </div>
        </div>
      ))}
      <div className="axis-ends"><span>Fewer deaths averted</span><span>No difference</span><span>More deaths averted</span></div>
      <p className="note">The optimiser counts only the people it protects directly. The simulation also counts
        infections prevented by reaching more people, which probably explains the gap.</p>

      <h4>Doses sent to each state in these tests</h4>
      <div className="planner-controls">
        <fieldset>
          <legend>Doses available nationally</legend>
          {supplies.map((o) => (
            <button key={o} type="button" aria-pressed={o === supply} className={o === supply ? 'choice active' : 'choice'}
                    onClick={() => setSupply(o)}>{million(o)}</button>
          ))}
        </fieldset>
      </div>
      <div className="table-scroll" tabIndex="0" role="region" aria-label="Doses sent to each state">
        <table>
          <thead><tr><th scope="col">State</th>{shown.map((p) => <th scope="col" key={p.plan}>{p.plan}</th>)}</tr></thead>
          <tbody>
            {states.map((st) => (
              <tr key={st}><th scope="row">{st}</th>
                {shown.map((p) => <td key={p.plan} className={p.doses_sent[st] ? '' : 'none'}>
                  {p.doses_sent[st] ? number(p.doses_sent[st]) : 'None'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">Doses are rounded to the nearest thousand and include expected wastage. 5% is held in
        reserve. {supply === 3000000 && '“State by state” gives over-65s two doses in Kaduna and Imo, a mix in Kano, and one elsewhere.'}</p>
    </section>
  );
};

const DosePlanner = ({ goTo }) => {
  const { data, error } = useApi('/api/scenarios');
  if (!data) return <Status error={error} />;
  return (
    <div className="planner">
      <h2>How many doses, and where?</h2>
      {data.update && <p className="update" role="status"><strong>Being updated.</strong> {data.update}</p>}
      <HowMany scenarios={data.first_dose} />
      <Where tests={data.optimiser_tests} plans={data.plans} goTo={goTo} />
      <p className="on-dark">Saved results from the Covasim model, 60 matched runs per plan. The two parts come from
        separate experiments, so compare plans within a part, not between them.</p>
    </div>
  );
};

export default DosePlanner;

import { useState } from 'react';
import { useApi, number, percent } from '../api';
import Status from './Status';

const whole = (v) => { const n = Math.round(Math.abs(v)); return n === 0 ? '0%' : `${v > 0 ? '+' : '−'}${n}%`; };
const kind = (r) => (r.low > 0 ? 'better' : r.high < 0 ? 'worse' : 'level');

const Choices = ({ legend, options, value, onChange }) => (
  <fieldset>
    <legend>{legend}</legend>
    <div className="choices">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} className={o.id === value ? 'choice active' : 'choice'}
                onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  </fieldset>
);

const WrongMap = () => {
  const { data, error } = useApi('/api/robustness');
  const [assumed, setAssumed] = useState('pattern2020');
  const [truth, setTruth] = useState('pattern2021');
  if (!data?.results) return <Status error={error || data} />;

  const { patterns, plans, results } = data;
  const find = (t, a) => results.find((r) => r.true === t && r.assumed === a);
  const r = find(truth, assumed);
  const k = kind(r);
  const plan = plans.find((p) => p.id === assumed);
  const pattern = patterns.find((p) => p.id === truth);
  const right = assumed === truth;
  const max = Math.max(...results.map((x) => Math.max(x.averted, x.by_population)));
  const none = Object.entries(plan.doses_sent).filter(([, d]) => !d).map(([s]) => s);

  return (
    <div className="planner">
      <h2>What if the map is wrong?</h2>
      <section className="panel">
        <p className="lead">Choosing which states get doses means knowing where the virus is spreading. Surveys in Nigeria
          disagreed about that. <strong>Pick what the plan assumes and what is really happening.</strong></p>
        <div className="map-controls">
          <Choices legend="The plan assumes" options={plans} value={assumed} onChange={setAssumed} />
          <Choices legend="The real pattern of spread" options={patterns} value={truth} onChange={setTruth} />
        </div>
        <p className="note about">{pattern.about}{' '}
          {pattern.link && <a href={pattern.link}>Read the survey</a>}</p>

        <div className={`verdict ${k === 'worse' ? 'worse' : k === 'level' ? 'close' : ''}`} aria-live="polite">
          <strong>{k === 'better' ? `The plan averts ${whole(r.gain).slice(1)} more deaths`
            : k === 'worse' ? `The plan averts ${whole(r.gain).slice(1)} fewer deaths` : 'No clear difference'}</strong>
          <span>Compared with sharing by population{right ? ', because the map is right' : ''}.
            {' '}95% interval {whole(r.low)} to {whole(r.high)}.</span>
        </div>
        {[['This plan', r.averted, k === 'better'], ['Sharing by population', r.by_population, k === 'worse']].map(([label, v, best]) => (
          <div className={`range ${best ? 'best' : ''}`} key={label}>
            <div className="range-label"><strong>{label}</strong><span>{number(v)} deaths averted</span></div>
            <div className="track tall"><div style={{ width: `${(v / max) * 100}%` }} /></div>
          </div>
        ))}

        <h4>Where this plan sends doses</h4>
        <div className="table-scroll" tabIndex="0" role="region" aria-label="Where this plan sends doses">
          <table>
            <thead><tr><th scope="col">State</th><th scope="col">Doses sent</th><th scope="col">People infected without vaccine</th></tr></thead>
            <tbody>
              {Object.entries(plan.doses_sent).map(([s, d]) => (
                <tr key={s}><th scope="row">{s}</th>
                  <td className={d ? '' : 'none'}>{d ? number(d) : 'None'}</td>
                  <td>{percent(pattern.infected[s])}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note"><strong>{none.length} of 6 states get nothing under this plan.</strong> Sharing by population
          gives every state some doses.</p>
      </section>

      <section className="panel">
        <h3>Every combination</h3>
        <p className="lead">Plans that hedge did better than sharing by population every time. Relying on
          a single survey sometimes did harm.</p>
        <div className="table-scroll" tabIndex="0" role="region" aria-label="Extra deaths averted for every combination">
          <table className="grid">
            <thead>
              <tr><th scope="col" rowSpan="2">Plan assumes</th><th scope="colgroup" colSpan="3">Real pattern of spread</th></tr>
              <tr>{patterns.map((p) => <th scope="col" key={p.id}>{p.label}</th>)}</tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id}><th scope="row">{p.label}</th>
                  {patterns.map((t) => {
                    const c = find(t.id, p.id);
                    return <td key={t.id} className={`${kind(c)} ${p.id === assumed && t.id === truth ? 'chosen' : ''}`}>{whole(c.gain)}</td>;
                  })}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">Extra deaths averted compared with sharing by population. Green is better, red is worse, and yellow
          means no clear difference. The two hedging plans are “Equal spread everywhere” and “Average of the three patterns”.</p>
      </section>

      <p className="on-dark">Saved results: {number(data.supply)} doses, one dose each, {data.runs} matched runs per plan. A first dose is
        assumed to give 77% of the protection of two. No survey covered all six states, so nearby states stand in for the missing ones.</p>
    </div>
  );
};

export default WrongMap;

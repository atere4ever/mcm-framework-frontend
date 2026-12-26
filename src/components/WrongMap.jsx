import { useState } from 'react';
import { useApi, number, percent } from '../api';
import Status from './Status';

const whole = (v) => { const n = Math.round(Math.abs(v)); return n === 0 ? '0%' : `${v > 0 ? '+' : '−'}${n}%`; };
const kind = (r) => (r.low > 0 ? 'better' : r.high < 0 ? 'worse' : 'level');

const Choices = ({ legend, options, value, onChange, row }) => (
  <fieldset className="choice-set">
    <legend>{legend}</legend>
    <div className={row ? 'choices row' : 'choices'}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} className={o.id === value ? 'choice active' : 'choice'}
                onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  </fieldset>
);

const LOW = -5;
const HIGH = 40;
const at = (v) => `${((v - LOW) / (HIGH - LOW)) * 100}%`;

const FairShare = ({ fair, patterns }) => {
  const [share, setShare] = useState(0.5);
  const [wastage, setWastage] = useState('uncertain');
  const unsure = wastage === 'uncertain';
  const options = fair.options.filter((x) => !unsure || x.uncertain);
  const chosen = options.find((x) => x.share === share);
  const free = options.find((x) => x.share === 0);
  const o = unsure ? { ...chosen, ...chosen.uncertain } : chosen;
  const states = Object.keys(o.doses_sent);
  const none = states.filter((s) => !o.doses_sent[s]).length;
  const unclear = o.results.filter((r) => r.low <= 0).map((r) => patterns.find((p) => p.id === r.true).label);
  const costs = o.results.map((r) => (unsure
    ? Math.round(100 * (1 - r.averted / free.uncertain.results.find((x) => x.true === r.true).averted)) : Math.round(r.cost)));
  const [least, most] = [Math.min(...costs), Math.max(...costs)];
  const highest = Math.max(...options.filter((x) => (unsure ? x.uncertain.passes : x.passes)).map((x) => x.share));
  const cost = most <= 0 ? 'no' : least <= 0 ? `up to ${most}%` : least === most ? `${most}%` : `${least}% to ${most}%`;
  const wastageChange = (id) => { if (id === 'uncertain' && share === 0.75) setShare(0.5); setWastage(id); };

  return (
    <section className="panel">
      <h3>Can it be fair as well?</h3>
      <p className="lead">Hedging has a cost: some states get nothing. This plan guarantees every state a share of the doses it
        would get by population. The rest follow the average of the three patterns.</p>
      <Choices legend="Guaranteed share" value={share} onChange={setShare} row
               options={options.map((x) => ({ id: x.share, label: x.share ? percent(x.share) : 'None' }))} />
      <Choices legend="Wastage in each state" value={wastage} onChange={wastageChange} row
               options={[{ id: 'uncertain', label: 'Uncertain' }, { id: 'known', label: 'Known exactly' }]} />

      <div className={`verdict ${o.passes ? '' : 'close'}`} aria-live="polite">
        <strong>{o.passes ? 'Clear gain under all three patterns' : `No clear gain under the ${unclear.join(' or the ')}`}</strong>
        <span>{share === 0 ? `${none} of ${states.length} states get nothing.`
          : `Every state gets some doses. The guarantee costs ${cost} ${most <= 0 ? 'deaths averted.' : 'of the deaths averted without it.'}`}
          {share === highest && ' This is the highest guarantee tested with a clear gain every time.'}</span>
      </div>

      <p className="grid-title">Extra deaths averted compared with sharing by population, by real pattern of spread</p>
      {o.results.map((r) => (
        <div className="test" key={r.true}>
          <div className="test-label"><strong>{patterns.find((p) => p.id === r.true).label}: {whole(r.gain)}</strong>
            <span>95% interval {whole(r.low)} to {whole(r.high)}</span></div>
          <div className="axis" role="img" aria-label={`${whole(r.gain)}, 95% interval ${whole(r.low)} to ${whole(r.high)}`}>
            <b style={{ left: at(0) }} />
            <i style={{ left: at(r.low), width: `${((r.high - r.low) / (HIGH - LOW)) * 100}%` }} />
            <span className="dot simulated" style={{ left: at(r.gain) }} />
          </div>
        </div>
      ))}
      <p className="note">The vertical line marks no difference. {unsure && 'Plans are built on average wastage, and true wastage varies within its measured range. A 75% guarantee was tested only with wastage known exactly.'}</p>
      <p className="note"><strong>This result may depend on one state, Imo.</strong> With only the first six states, the 50% guarantee showed
        no clear gain once wastage was uncertain. <a href="#progress">See progress</a></p>

      <h4>What each state receives</h4>
      <div className="table-scroll" tabIndex="0" role="region" aria-label="What each state receives">
        <table>
          <thead><tr><th scope="col">State</th><th scope="col">Doses, this plan</th><th scope="col">Doses, by population</th>
            <th scope="col">Over-65s covered, this plan</th></tr></thead>
          <tbody>
            {states.map((s) => (
              <tr key={s}><th scope="row">{s}</th>
                <td className={o.doses_sent[s] ? '' : 'none'}>{o.doses_sent[s] ? number(o.doses_sent[s]) : 'None'}</td>
                <td>{number(fair.by_population.doses_sent[s])}</td>
                <td>{percent(o.over65_covered[s])}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">A guarantee makes the plan fairer, not equal. Kano gets the most in every version shown here. It has the
        highest infection rate when the three patterns are averaged, and the largest population.</p>
    </section>
  );
};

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
        <p className="note"><strong>{none.length} of {Object.keys(plan.doses_sent).length} states get nothing under this plan.</strong> Sharing by population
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

      {data.fair && <FairShare fair={data.fair} patterns={patterns} />}

      <p className="on-dark">Saved results: {number(data.supply)} doses, one dose each, {data.runs} matched runs per plan. A first dose is
        assumed to give 77% of the protection of two. No survey covered all eight states, so nearby states stand in for the missing ones.</p>
    </div>
  );
};

export default WrongMap;

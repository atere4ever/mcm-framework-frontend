import { useApi } from '../api';
import Status from './Status';

const signed = (v) => { const n = Math.round(Math.abs(v)); return n === 0 ? '0%' : `${v > 0 ? '+' : '−'}${n}%`; };
const kind = (r) => (r.low > 0 ? 'better' : r.high < 0 ? 'worse' : 'level');

const DONE = [
  ['Two more states', 'Nasarawa and Imo joined the first six, so all six zones of Nigeria are now covered. The main tests were run again.'],
  ['Uncertain wastage', 'Plans are built on average wastage, then tested with each state’s true wastage drawn from its measured range.'],
  ['A first dose that partly protects everyone', 'The main tests assume a first dose fully protects some people. If it partly protects everyone instead, one dose each still averts more deaths than two: 54% more at 1 million doses and 36% more at 3 million.'],
];
const NEXT = [
  ['24 states', 'All 23 states in the wastage study and the FCT, with about 70% of Nigeria’s people. The pass rules were written down before any run. It is waiting for detailed census ages for 16 states.'],
  ['Newer age figures', 'The model uses the 2006 census, where 4.3% of people in Imo are 65 or over. A 2018/19 survey puts it at 10.9%. The results need checking against both.'],
];

const List = ({ items }) => (
  <dl className="progress-list">
    {items.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
  </dl>
);

const Progress = ({ goTo }) => {
  const { data, error } = useApi('/api/robustness');
  if (!data?.six_states) return <Status error={error || data} />;
  const { patterns, six_states: six, fair } = data;
  const eight = fair.options.find((o) => o.share === 0.5).uncertain.results;
  const row = (results) => patterns.map((p) => {
    const r = results.find((x) => x.true === p.id);
    return <td key={p.id} className={kind(r)}>{signed(r.gain)}<small>{signed(r.low)} to {signed(r.high)}</small></td>;
  });

  return (
    <div className="planner">
      <h2>Progress</h2>
      <section className="panel">
        <h3>The main weakness so far</h3>
        <p className="lead">Guaranteeing every state half its population share of doses looks fair and still averts more deaths.{' '}
          <strong>But that result may depend on one state, Imo.</strong></p>
        <div className="table-scroll" tabIndex="0" role="region" aria-label="The guarantee with six and eight states">
          <table className="grid">
            <thead>
              <tr><th scope="col" rowSpan="2">States in the model</th><th scope="colgroup" colSpan="3">Real pattern of spread</th></tr>
              <tr>{patterns.map((p) => <th scope="col" key={p.id}>{p.label}</th>)}</tr>
            </thead>
            <tbody>
              <tr><th scope="row">First six</th>{row(six.uncertain)}</tr>
              <tr><th scope="row">All eight</th>{row(eight)}</tr>
            </tbody>
          </table>
        </div>
        <p className="note">Extra deaths averted compared with sharing by population, with 95% intervals, when wastage is uncertain.
          Green is a clear gain, and yellow means no clear difference.</p>
        <p className="lead progress-why">With six states there was no clear gain under either survey pattern. Adding Nasarawa and Imo changed that. The plan sends
          Imo more doses than its population share, and averts more deaths there. In Nasarawa it averts fewer.</p>
        <button type="button" className="choice" onClick={() => goTo('map')}>See the plans</button>
      </section>
      <section className="panel"><h3>Being tested next</h3><List items={NEXT} /></section>
      <section className="panel"><h3>Done in December 2026</h3><List items={DONE} /></section>
    </div>
  );
};

export default Progress;

import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { SIM_BASE, number } from '../api';

const SPREADS = [['slower', 'Slower'], ['fitted', 'As in 2020'], ['faster', 'Faster']];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const million = (n) => `${n / 1e6} million`;

const Bar = ({ label, value, max, best }) => (
  <div className={`range ${best ? 'best' : ''}`}>
    <div className="range-label"><strong>{label}</strong>
      <span>{number(value.deaths_averted)} deaths averted</span></div>
    <div className="track tall"><div style={{ width: `${Math.max(0, (value.deaths_averted / max) * 100)}%` }} /></div>
  </div>
);

// When the simulator last answered. It sleeps after 15 idle minutes, so for 10 minutes it is taken as awake
let answeredAt = 0;
const recentlyAwake = () => Date.now() - answeredAt < 10 * 60 * 1000;

const BUTTON = { checking: 'Checking simulator…', waking: 'Waking the simulator…', failed: 'Simulator unavailable' };

const LiveSimulation = () => {
  const [awake, setAwake] = useState(() => (recentlyAwake() ? 'ready' : 'checking'));
  const [settings, setSettings] = useState({ doses: 1000000, protection: 77, spread: 'fitted', runs: 10 });
  const [job, setJob] = useState(null);
  const [used, setUsed] = useState(null);
  const [error, setError] = useState('');
  const began = useRef(null);
  const open = useRef(true);
  const set = (k) => (v) => setSettings((s) => ({ ...s, [k]: v }));
  const busy = job && ['queued', 'running'].includes(job.status);

  // The free server sleeps when nobody is using it, so wake it as soon as this screen opens.
  // Say it is waking only if it hasn't answered within 3 seconds.
  useEffect(() => {
    let current = true;
    open.current = true;
    const slow = recentlyAwake() ? null : setTimeout(() => setAwake('waking'), 3000);
    (async () => {
      for (let i = 0; i < 30 && current; i += 1) {
        try {
          await axios.get(`${SIM_BASE}/health`, { timeout: 60000 });
          clearTimeout(slow);
          answeredAt = Date.now();
          if (current) setAwake('ready');
          return;
        } catch { await wait(4000); }
      }
      clearTimeout(slow);
      if (current) { answeredAt = 0; setAwake('failed'); }
    })();
    return () => { current = false; open.current = false; clearTimeout(slow); };
  }, []);

  const run = async () => {
    setError(''); setUsed(settings); began.current = null;
    setJob({ status: 'queued', done: 0, total: settings.runs * 2, ahead: 0, result: null });
    try {
      let { data } = await axios.post(`${SIM_BASE}/jobs`, settings, { timeout: 60000 });
      let misses = 0;
      while (open.current) {
        if (data.status === 'running' && !began.current) began.current = { at: Date.now(), done: data.done };
        setJob(data);
        if (!['queued', 'running'].includes(data.status)) break;
        await wait(1500);
        try {
          ({ data } = await axios.get(`${SIM_BASE}/jobs/${data.id}`, { timeout: 30000 }));
          misses = 0;
        } catch (e) {
          misses += 1;
          if (e.response || misses > 5) throw e;
        }
      }
      if (open.current && data.status !== 'finished') throw new Error();
    } catch (e) {
      if (!open.current) return;
      setJob(null);
      const detail = e.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'The simulation stopped before it finished. Please run it again.');
    }
  };

  const timeLeft = () => {
    const b = began.current;
    if (!b || job.done - b.done < 3) return '';
    const s = ((Date.now() - b.at) / (job.done - b.done) / 1000) * (job.total - job.done);
    return s < 60 ? ', less than a minute left' : `, about ${Math.ceil(s / 60)} minutes left`;
  };
  const r = job?.result;
  const perRun = job ? job.total / used.runs : 2;       // simulations in each paired run
  const oneWins = r && r.one.deaths_averted > r.two.deaths_averted;
  const wins = r && (oneWins ? r.one_dose_better_in : r.runs - r.one_dose_better_in);
  const clear = r && r.runs >= 5 && wins / r.runs >= 0.8;

  return (
    <div className="planner">
      <h2>Run a live simulation</h2>
      <section className="panel">
        <p className="lead">Choose the settings, then watch a new epidemic simulation compare one dose each with two.</p>
        <div className="live-controls">
          <label className="slider">
            <span>Doses available nationally: <strong>{million(settings.doses)}</strong></span>
            <input type="range" min="500000" max="5000000" step="250000" value={settings.doses} disabled={busy}
                   onChange={(e) => set('doses')(+e.target.value)} />
          </label>
          <label className="slider">
            <span>A first dose gives <strong>{settings.protection}%</strong> of the protection of two</span>
            <input type="range" min="30" max="90" step="1" value={settings.protection} disabled={busy}
                   onChange={(e) => set('protection')(+e.target.value)} />
          </label>
          <fieldset disabled={busy}>
            <legend>How fast the disease spreads</legend>
            {SPREADS.map(([v, label]) => (
              <button key={v} type="button" aria-pressed={settings.spread === v}
                      className={settings.spread === v ? 'choice active' : 'choice'} onClick={() => set('spread')(v)}>{label}</button>
            ))}
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Number of paired runs (more is slower and more reliable)</legend>
            {[5, 10, 20].map((n) => (
              <button key={n} type="button" aria-pressed={settings.runs === n}
                      className={settings.runs === n ? 'choice active' : 'choice'} onClick={() => set('runs')(n)}>{n}</button>
            ))}
            <p className="hint">Each paired run is two simulations: one dose each, and two doses each.
              {' '}{settings.runs} paired runs means {settings.runs * 2} simulations.</p>
          </fieldset>
        </div>
        <button type="button" className="assess-btn run" onClick={run} disabled={busy || awake !== 'ready'}>
          {busy ? 'Running…' : BUTTON[awake] || 'Run simulation'}
        </button>
        {awake === 'waking' && <p className="note" role="status">The live simulator runs separately from the saved results and sleeps
          when nobody is using it. Waking it can take a minute or two.</p>}
        {awake === 'failed' && <p className="note" role="alert">The simulator isn’t answering. Refresh the page to try again, or use the saved results on the first screen.</p>}
        {error && <p className="note error" role="alert">{error}</p>}
      </section>

      {job && (
        <section className="panel" aria-live="polite">
          {busy && (
            <>
              <p>{job.status === 'queued'
                ? (job.ahead > 0 ? `Waiting in line, position ${job.ahead}` : 'Starting…')
                : `${Math.floor(job.done / perRun)} of ${used.runs} paired runs done (${job.done} of ${job.total} simulations)${timeLeft()}`}</p>
              <div className="track progress"><div style={{ width: `${(job.done / job.total) * 100}%` }} /></div>
            </>
          )}
          {r && (
            <>
              <div className={`verdict ${busy ? 'interim' : clear ? '' : 'close'}`}>
                {busy && <span className="badge">Interim: still running</span>}
                <strong>{busy ? 'So far: ' : ''}{!clear ? 'No clear winner' : oneWins ? 'One dose each does better' : 'Two doses each does better'}</strong>
                <span>
                  {clear
                    ? `${oneWins ? 'One dose' : 'Two doses'} each averted more deaths in ${wins} of ${r.runs} runs.`
                    : `One dose did better in ${r.one_dose_better_in} of ${r.runs} ${r.runs === 1 ? 'run' : 'runs'}, and two doses in ${r.runs - r.one_dose_better_in}.`}
                  {!clear && !busy && used.runs < 20 && ' Choose more runs to continue from these.'}
                </span>
              </div>
              <Bar label="One dose each" value={r.one} best={!busy && clear && oneWins}
                   max={Math.max(r.one.deaths_averted, r.two.deaths_averted, 1) * 1.05} />
              <Bar label="Two doses each" value={r.two} best={!busy && clear && !oneWins}
                   max={Math.max(r.one.deaths_averted, r.two.deaths_averted, 1) * 1.05} />
              <p className="note">{busy ? 'Interim averages' : 'Averages'} for {million(used.doses)} doses, first-dose protection of {used.protection}%
                {' '}and {used.spread === 'fitted' ? 'spread as in 2020' : `${used.spread} spread than in 2020`}. Without vaccine, this model gives about
                {' '}{number(r.deaths_without_vaccine)} deaths in the eight states over seven months.</p>
            </>
          )}
        </section>
      )}
      <p className="on-dark">Live runs simulate 10,000 people, against 50,000 in the full study, so expect more variation. Ten runs usually take two to four minutes.
        Runs without vaccine are saved in advance. Repeating the same settings gives the same answer. “Clear” here means at least 8 in 10 runs agree.</p>
    </div>
  );
};

export default LiveSimulation;

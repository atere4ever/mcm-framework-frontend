import { useState } from 'react';
import { useApi } from '../api';
import Status from './Status';

const TIERS = {
  1: ['Published', 'A published figure'],
  2: ['Estimated', 'Fitted, dated, or standing in for something not measured'],
  3: ['Placeholder', 'An assumption, still to be sourced'],
};

const Available = ({ inputs, summary }) => (
  <>
    <p className="lead">{summary.tier_1_count} of {summary.total_inputs} inputs are published figures.
      {' '}{summary.tier_2_count} are estimates or stand-ins, so results are not ready for policy use.</p>
    <div className="tier-breakdown">
      {[1, 2, 3].filter((t) => inputs.some((i) => i.tier === t)).map((t) => (
        <section key={t} className={`tier-item tier-${t}`}>
          <h3>{TIERS[t][0]} <small>{TIERS[t][1]}</small></h3>
          <ul>
            {inputs.filter((i) => i.tier === t).map((i) => (
              <li key={i.name}><strong>{i.name}</strong><span>{i.source}</span></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </>
);

const Planned = ({ name, inputs }) => (
  <>
    <p className="lead"><strong>{name} is planned next.</strong> There are no scores yet, because its data still
      has to be collected and checked.</p>
    <section className="tier-item planned">
      <h3>Data needed for {name}</h3>
      <ul>{inputs.map((i) => <li key={i.name}>{i.name}</li>)}</ul>
    </section>
  </>
);

const Country = ({ code, name }) => {
  const { data, error } = useApi(`/api/assess/${code}`);
  if (!data?.data?.inputs) return <Status error={error || data} />;
  return (
    <div className="assessment-results">
      {data.data.status === 'planned'
        ? <Planned name={name} inputs={data.data.inputs} />
        : <Available {...data.data} />}
    </div>
  );
};

const CountryAssessment = () => {
  const { data, error } = useApi('/api/countries');
  const [code, setCode] = useState('NGA');
  if (!data) return <Status error={error} />;
  const country = data.countries.find((c) => c.code === code) || data.countries[0];

  return (
    <div className="country-assessment">
      <h2>Data behind the model</h2>
      <div className="assessment-controls">
        <label htmlFor="country">Country</label>
        <select id="country" className="country-select" value={country.code} onChange={(e) => setCode(e.target.value)}>
          {data.countries.map((c) => (
            <option key={c.code} value={c.code}>{c.name}{c.status === 'planned' ? ' (planned next)' : ''}</option>
          ))}
        </select>
      </div>
      <Country key={country.code} code={country.code} name={country.name} />
    </div>
  );
};

export default CountryAssessment;

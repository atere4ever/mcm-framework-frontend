import { useApi } from '../api';
import Status from './Status';

const TIERS = {
  1: ['Published', 'A published figure'],
  2: ['Estimated', 'Fitted, or published but dated'],
  3: ['Placeholder', 'An assumption, still to be sourced'],
};

const CountryAssessment = () => {
  const { data, error } = useApi('/api/assess/NGA');
  if (!data?.data?.inputs) return <Status error={error || data} />;
  const { inputs, summary } = data.data;

  return (
    <div className="country-assessment">
      <h2>Data behind the Nigeria model</h2>
      <div className="assessment-results">
        <p className="lead">{summary.tier_1_count} of {summary.total_inputs} inputs are published figures.
          {' '}{summary.tier_3_count} are still placeholders, so results are not ready for policy use.</p>
        <div className="tier-breakdown">
          {[1, 2, 3].map((t) => (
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
        <p className="note">Other countries will appear here once their data has been collected and checked.</p>
      </div>
    </div>
  );
};

export default CountryAssessment;

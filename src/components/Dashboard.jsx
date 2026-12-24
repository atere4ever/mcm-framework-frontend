import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { useApi } from '../api';
import Status from './Status';

const Dashboard = () => {
  const assess = useApi('/api/assess/NGA');
  const states = useApi('/api/states');
  if (!assess.data?.data?.inputs || !states.data) {
    return <Status error={assess.error || states.error || (assess.data && !assess.data.data?.inputs)} />;
  }
  const s = assess.data.data.summary;
  const scores = states.data.states
    .map((x) => ({ state: x.state, score: Math.round(x.reliability_score * 100) }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="dashboard">
      <h2>Overview</h2>
      <div className="stats-grid">
        {[['States covered', scores.length, 'of 36, plus the FCT'],
          ['Published inputs', s.tier_1_count, `of ${s.total_inputs}`],
          ['Estimated inputs', s.tier_2_count, 'fitted or dated'],
          ['Placeholder inputs', s.tier_3_count, 'still to be sourced']].map(([title, value, label]) => (
            <div className="stat-card" key={title}>
              <h3>{title}</h3>
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
        ))}
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h4>Cold chain reliability score, out of 100</h4>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={scores} layout="vertical" margin={{ left: 8, right: 32 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} />
              <YAxis type="category" dataKey="state" width={66} />
              <Tooltip formatter={(v) => [v, 'Score']} />
              <Bar dataKey="score" fill="#2E86AB" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="score" position="right" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="framework-insights">
          <h4>What the case study shows so far</h4>
          <ul>
            <li>With 1 million doses, <strong>one dose each averts 76% more deaths</strong> than two doses each
              (95% interval 65% to 90%).</li>
            <li>Optimising how doses are split between states showed <strong>no detectable gain</strong> over
              sharing by population.</li>
            <li>The optimiser’s best plan at 2 million doses <strong>did worse</strong> when it was simulated.</li>
            <li>These results test the method. They are not yet findings about Nigeria.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { useApi } from '../api';
import Status from './Status';

const Dashboard = () => {
  const assess = useApi('/api/assess/NGA');
  const states = useApi('/api/states');
  if (!assess.data?.data?.inputs || !states.data?.states?.[0]?.wastage) {
    return <Status error={assess.error || states.error || assess.data} />;
  }
  const s = assess.data.data.summary;
  const wastage = states.data.states
    .map((x) => ({ state: x.state, rate: Math.round(x.wastage.value * 100) }))
    .sort((a, b) => a.rate - b.rate);

  return (
    <div className="dashboard">
      <h2>Overview</h2>
      <div className="stats-grid">
        {[['States covered', wastage.length, 'of 36, plus the FCT'],
          ['Published inputs', s.tier_1_count, `of ${s.total_inputs}`],
          ['Estimated inputs', s.tier_2_count, 'fitted, dated or stand-ins'],
          ['Placeholder inputs', s.tier_3_count, s.tier_3_count ? 'still to be sourced' : 'all now have a source']].map(([title, value, label]) => (
            <div className="stat-card" key={title}>
              <h3>{title}</h3>
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
        ))}
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h4>Vaccine wastage measured in 2019, % of doses</h4>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={wastage} layout="vertical" margin={{ left: 8, right: 32 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 40]} />
              <YAxis type="category" dataKey="state" width={66} />
              <Tooltip formatter={(v) => [`${v}%`, 'Wastage']} />
              <Bar dataKey="rate" fill="#2E86AB" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="rate" position="right" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="framework-insights">
          <h4>What the case study shows so far</h4>
          <ul>
            <li>With 1 million doses, <strong>one dose each averts 59% more deaths</strong> than two doses each
              (95% interval 55% to 62%), if a first dose gives 77% of the protection of two.</li>
            <li>Optimising how doses are split between states showed <strong>no clear gain</strong> over
              sharing by population.</li>
            <li>The optimiser’s best plan at 3 million doses <strong>did worse</strong> when it was simulated.</li>
            <li>These results test the method. They are not yet findings about Nigeria.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

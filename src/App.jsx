import { useState } from 'react';
import Dashboard from './components/Dashboard';
import DosePlanner from './components/DosePlanner';
import CountryAssessment from './components/CountryAssessment';
import LiveSimulation from './components/LiveSimulation';
import ReliabilityCalculator from './components/ReliabilityCalculator';
import { SIM_BASE, useApi } from './api';
import './App.css';

const VIEWS = [
  ['planner', '💉 How many doses, and where?', DosePlanner],
  ...(SIM_BASE ? [['live', '▶️ Run it live', LiveSimulation]] : []),
  ['dashboard', '📊 Overview', Dashboard],
  ['assessment', '🎯 Data behind the model', CountryAssessment],
  ['calculator', '❄️ Cold chain by state', ReliabilityCalculator],
];

function App() {
  const [view, setView] = useState('planner');
  const { data, error } = useApi('/api/health');
  const status = error ? 'offline' : data ? 'online' : 'checking';
  const View = VIEWS.find(([id]) => id === view)[2];

  return (
    <div className="app">
      <header className="app-header">
        <h1>MCM Allocation Framework</h1>
        <p>Compare ways to allocate scarce medical countermeasures, tested in an epidemic simulation</p>
        <p className="case-study">Built for low- and middle-income countries. Case study: COVID-19 vaccines in Nigeria.
          Planned next: Ghana and Kenya.</p>
        <div className="api-status">Server: <span className={status}>{status}</span></div>
      </header>

      <nav className="app-nav" aria-label="Screens">
        {VIEWS.map(([id, label]) => (
          <button key={id} className={view === id ? 'active' : ''} aria-current={view === id ? 'page' : undefined}
                  onClick={() => setView(id)}>{label}</button>
        ))}
      </nav>

      <main className="app-main"><View /></main>

      <footer className="app-footer">
        <p><strong>Research prototype, not for decisions.</strong> Several inputs are still assumptions.</p>
        <p>Medical Countermeasure (MCM) Allocation Framework · Oluwashina Atere</p>
      </footer>
    </div>
  );
}

export default App;

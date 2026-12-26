import { useEffect, useRef, useState } from 'react';
import Dashboard from './components/Dashboard';
import DosePlanner from './components/DosePlanner';
import CountryAssessment from './components/CountryAssessment';
import LiveSimulation from './components/LiveSimulation';
import WrongMap from './components/WrongMap';
import Progress from './components/Progress';
import Wastage from './components/Wastage';
import { SIM_BASE, useApi } from './api';
import './App.css';

const VIEWS = [
  ['planner', '💉 How many doses, and where?', DosePlanner],
  ['map', '🗺️ What if the map is wrong?', WrongMap],
  ...(SIM_BASE ? [['live', '▶️ Run it live', LiveSimulation]] : []),
  ['dashboard', '📊 Overview', Dashboard],
  ['progress', '🧪 Progress', Progress],
  ['assessment', '🎯 Data behind the model', CountryAssessment],
  ['wastage', '📦 Wastage by state', Wastage],
];

// Each screen has its own address, such as #map, so it can be linked to and works with the back button
const fromAddress = () => {
  const id = window.location.hash.slice(1);
  return VIEWS.some(([v]) => v === id) ? id : VIEWS[0][0];
};

function App() {
  const [view, setView] = useState(fromAddress);
  const { data, error } = useApi('/api/health');
  const status = error ? 'offline' : data ? 'online' : 'checking';
  const nav = useRef(null);
  const open = (id) => {
    if (window.location.hash.slice(1) === id) window.scrollTo(0, 0);
    else window.location.hash = id;
  };
  useEffect(() => {
    const follow = () => { setView(fromAddress()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);
  // On a phone the tabs scroll sideways, so keep the open one in sight
  useEffect(() => {
    const tab = nav.current.querySelector('.active');
    nav.current.scrollLeft = tab.offsetLeft - (nav.current.clientWidth - tab.offsetWidth) / 2;
  }, [view]);
  const View = VIEWS.find(([id]) => id === view)[2];

  return (
    <div className="app">
      <header className="app-header">
        <h1>MCM Allocation Framework</h1>
        <div className="api-status">Saved results: <span className={status}>{status}</span></div>
      </header>

      <nav className="app-nav" aria-label="Screens" ref={nav}>
        {VIEWS.map(([id, label]) => (
          <button key={id} className={view === id ? 'active' : ''} aria-current={view === id ? 'page' : undefined}
                  onClick={() => open(id)}>{label}</button>
        ))}
      </nav>

      <p className="working"><strong>Working results, not peer reviewed.</strong> Updated 26 December 2026.{' '}
        {view !== 'progress' && <a href="#progress">What’s changed and what’s next</a>}</p>

      {view === 'planner' && (
        <p className="intro">Compare ways to allocate scarce medical countermeasures, tested in an epidemic simulation.
          Built for low- and middle-income countries. Case study: COVID-19 vaccines in Nigeria. Planned next: Ghana and Kenya.</p>
      )}

      <main className="app-main"><View goTo={open} /></main>

      <footer className="app-footer">
        <p><strong>Research prototype, not for decisions.</strong> Several inputs are estimates or stand-ins.</p>
        <p>Medical Countermeasure (MCM) Allocation Framework · Oluwashina Atere</p>
      </footer>
    </div>
  );
}

export default App;

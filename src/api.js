import { useEffect, useState } from 'react';
import axios from 'axios';

// Set VITE_API_BASE to test against a different server
export const API_BASE = import.meta.env.VITE_API_BASE || 'https://mcm-framework-api.vercel.app';
// The live simulator. Its screen appears only when this is set
export const SIM_BASE = (import.meta.env.VITE_SIM_BASE || '').replace(/\/$/, '');

export const useApi = (path) => {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let current = true;
    setState({ data: null, error: null });
    axios.get(`${API_BASE}${path}`, { timeout: 20000 })
      .then((r) => current && setState({ data: r.data, error: null }))
      .catch((e) => current && setState({ data: null, error: e }));
    return () => { current = false; };
  }, [path]);
  return state;
};

export const number = (n) => Math.round(n).toLocaleString('en-GB');
export const percent = (x) => `${Math.round(x * 100)}%`;

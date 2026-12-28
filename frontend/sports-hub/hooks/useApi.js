import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../src/config/api';

/** Loads an endpoint. Pass null to wait. `poll` refreshes quietly while the tab is visible. */
export default function useApi(endpoint, poll = 0) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(endpoint) });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    setState({ data: null, error: null, loading: Boolean(endpoint) });
  }, [endpoint]);

  useEffect(() => {
    if (!endpoint) return;
    let current = true;
    const load = () => apiRequest(endpoint)
      .then((data) => current && setState({ data, error: null, loading: false }))
      .catch((error) => current && setState((old) => ({ data: old.data, error: old.data ? null : error, loading: false })));
    load();
    const timer = poll && setInterval(() => document.visibilityState === 'visible' && load(), poll);
    return () => { current = false; clearInterval(timer); };
  }, [endpoint, poll, version]);

  return { ...state, reload };
}

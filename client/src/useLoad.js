import { useEffect, useState } from 'react';

// Runs load() when `key` changes and tracks loading, data and error
export default function useLoad(load, key) {
  const [state, setState] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false; // ignore answers that arrive too late
    setState({ key, loading: true });

    load().then(
      (data) => !cancelled && setState({ key, data, loading: false }),
      (error) => !cancelled && setState({ key, error, loading: false })
    );

    return () => {
      cancelled = true;
    };
    // load is a new function on every render; key and attempt say when to run it
  }, [key, attempt]);

  const reload = () => {
    setState({ key, loading: true });
    setAttempt((n) => n + 1);
  };

  // Right after the key changes, the old result must not be shown
  const current = state.key === key ? state : { loading: true };
  return { ...current, reload };
}

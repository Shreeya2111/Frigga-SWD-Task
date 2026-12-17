import { Link, useSearchParams } from 'react-router-dom';
import { listBugs } from '../api.js';
import useLoad from '../useLoad.js';
import Badge from '../components/Badge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { SEVERITIES, STATUSES, formatDate, formatDuration, getStats } from '../utils/format.js';

// Counts cover every bug, so they do not change with the filters
function Stats() {
  const { data, error, loading } = useLoad(() => listBugs(), 'stats');
  const stats = data ? getStats(data) : null;
  const show = (value) => (loading ? '…' : error ? '—' : value);

  return (
    <section className="stats">
      <div className="card"><strong>{show(stats?.open)}</strong><span>Open bugs</span></div>
      <div className="card"><strong>{show(stats?.fixed)}</strong><span>Fixed bugs</span></div>
      <div className="card">
        <strong>{show(stats && formatDuration(stats.averageFixTime))}</strong>
        <span>Average fix time</span>
      </div>
    </section>
  );
}

export default function BugList() {
  // The filters live in the address bar, so they survive a reload or going back
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const severity = params.get('severity') || '';
  const filtered = Boolean(status || severity);

  const { data: bugs, error, loading, reload } = useLoad(
    () => listBugs({ status, severity }),
    params.toString()
  );

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }

  return (
    <>
      <h1>Bugs</h1>
      <Stats />

      <div className="filters">
        <label className="field">
          <span>Status</span>
          <select value={status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Severity</span>
          <select value={severity} onChange={(e) => setFilter('severity', e.target.value)}>
            <option value="">All</option>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>

      {loading && <p className="empty">Loading bugs…</p>}
      <ErrorMessage error={error} onRetry={reload} />

      {bugs?.length === 0 && (
        <p className="empty">
          {filtered ? 'No bugs match these filters.' : <>No bugs yet. <Link to="/report">Report the first one</Link></>}
        </p>
      )}

      <ul className="list">
        {bugs?.map((bug) => (
          <li key={bug._id}>
            <Link to={`/bugs/${bug._id}`} className="card row">
              <span className="row-title">{bug.title}</span>
              <Badge value={bug.severity} />
              <Badge value={bug.status} />
              <small>{formatDate(bug.createdAt)}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

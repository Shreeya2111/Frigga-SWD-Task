import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { deleteBug, getBug, getSimilarBugs, updateBug } from '../api.js';
import useLoad from '../useLoad.js';
import Badge from '../components/Badge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Field from '../components/Field.jsx';
import { formatDate } from '../utils/format.js';

const NOTE_LABELS = { rootCause: 'Root cause', fixNote: 'Fix note', testNote: 'Test note' };

// For each status: the one step that can follow, and the notes it requires
const NEXT_STEP = {
  Open: { status: 'Investigating', label: 'Start investigating', fields: [] },
  Investigating: { status: 'Fixed', label: 'Mark as fixed', fields: ['rootCause', 'fixNote'] },
  Fixed: { status: 'Verified', label: 'Mark as verified', fields: ['testNote'] },
};

function StatusForm({ bug, onUpdated, onReload }) {
  const step = NEXT_STEP[bug.status];
  const [notes, setNotes] = useState(() =>
    Object.fromEntries(step.fields.map((field) => [field, bug[field] || '']))
  );
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onUpdated(await updateBug(bug._id, { status: step.status, ...notes }));
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>Next step: {step.status}</h2>
      {/* Reloading helps if the bug was changed somewhere else */}
      <ErrorMessage error={error} hideDetails={step.fields.length > 0} onRetry={onReload} retryLabel="Reload bug" />

      {step.fields.map((field) => (
        <Field key={field} label={NOTE_LABELS[field]} error={error?.details?.[field]}>
          <textarea
            rows="3"
            value={notes[field]}
            onChange={(e) => setNotes({ ...notes, [field]: e.target.value })}
          />
        </Field>
      ))}

      <button className="primary" disabled={saving}>{saving ? 'Saving…' : step.label}</button>
    </form>
  );
}

function SimilarBugs({ id }) {
  const { data: matches, error, loading, reload } = useLoad(() => getSimilarBugs(id), id);

  return (
    <section>
      <h2>Similar past bugs</h2>
      {loading && <p className="empty">Looking for similar bugs…</p>}
      <ErrorMessage error={error} onRetry={reload} />
      {matches?.length === 0 && <p className="empty">No similar fixed bugs found.</p>}

      <ul className="list">
        {matches?.map((match) => (
          <li key={match._id} className="card">
            <div className="row">
              <Link to={`/bugs/${match._id}`} className="row-title">{match.title}</Link>
              <span className="badge">{Math.round(match.score * 100)}% match</span>
            </div>
            <dl>
              <dt>Root cause</dt>
              <dd>{match.rootCause}</dd>
              <dt>Fix</dt>
              <dd>{match.fixNote}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function BugDetail({ id }) {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(() => getBug(id), id);
  const [updated, setUpdated] = useState(null); // the newest copy after a status change
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const bug = updated || data;

  function reloadBug() {
    setUpdated(null);
    reload();
  }

  async function remove() {
    if (!window.confirm(`Delete "${bug.title}"? This cannot be undone.`)) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteBug(id);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err);
      setDeleting(false);
    }
  }

  if (loading) return <p className="empty">Loading bug…</p>;
  if (error) {
    return (
      <>
        <ErrorMessage error={error} onRetry={reloadBug} />
        <Link to="/">Back to bugs</Link>
      </>
    );
  }

  return (
    <>
      <Link to="/">← Back to bugs</Link>
      <h1>{bug.title}</h1>
      <p className="badges">
        <Badge value={bug.severity} /> <Badge value={bug.status} />
      </p>

      <section className="card">
        <dl>
          <dt>Description</dt>
          <dd>{bug.description}</dd>
          {bug.errorMessage && (
            <>
              <dt>Error message</dt>
              <dd><pre>{bug.errorMessage}</pre></dd>
            </>
          )}
          {Object.entries(NOTE_LABELS).map(
            ([field, label]) =>
              bug[field] && (
                <div key={field}>
                  <dt>{label}</dt>
                  <dd>{bug[field]}</dd>
                </div>
              )
          )}
          <dt>Reported</dt>
          <dd>{formatDate(bug.createdAt)}</dd>
          {bug.fixedAt && (
            <>
              <dt>Fixed</dt>
              <dd>{formatDate(bug.fixedAt)}</dd>
            </>
          )}
        </dl>
      </section>

      {/* key: a new status starts with a fresh form */}
      {NEXT_STEP[bug.status] && (
        <StatusForm key={bug.status} bug={bug} onUpdated={setUpdated} onReload={reloadBug} />
      )}

      <SimilarBugs id={id} />

      <ErrorMessage error={deleteError} />
      <button type="button" className="danger" onClick={remove} disabled={deleting}>
        {deleting ? 'Deleting…' : 'Delete bug'}
      </button>
    </>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBug } from '../api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Field from '../components/Field.jsx';
import { SEVERITIES } from '../utils/format.js';

export default function ReportBug() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', errorMessage: '', severity: 'medium' });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const fieldErrors = error?.details || {};

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // The server checks the fields, so its messages are the ones shown
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const bug = await createBug(form);
      navigate(`/bugs/${bug._id}`);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <>
      <h1>Report a bug</h1>
      <form className="card form" onSubmit={submit}>
        <ErrorMessage error={error} hideDetails />

        <Field label="Title" error={fieldErrors.title}>
          <input name="title" value={form.title} onChange={change} />
        </Field>
        <Field label="Description" error={fieldErrors.description}>
          <textarea name="description" rows="4" value={form.description} onChange={change} />
        </Field>
        <Field label="Error message (optional)" error={fieldErrors.errorMessage}>
          <textarea name="errorMessage" rows="4" className="mono" value={form.errorMessage} onChange={change} />
        </Field>
        <Field label="Severity" error={fieldErrors.severity}>
          <select name="severity" value={form.severity} onChange={change}>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>

        <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Report bug'}</button>
      </form>
    </>
  );
}

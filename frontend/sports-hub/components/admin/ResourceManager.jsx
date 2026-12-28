import { useState } from 'react';
import toast from 'react-hot-toast';
import useApi from '../../hooks/useApi';
import { apiRequest } from '../../src/config/api';
import { Dialog, Field, Load } from '../ui';

const get = (doc, path) => path.split('.').reduce((value, key) => value?.[key], doc);
const set = (doc, path, value) => {
  const [key, ...rest] = path.split('.');
  return { ...doc, [key]: rest.length ? set(doc?.[key] || {}, rest.join('.'), value) : value };
};
const localDay = (date) => { const d = new Date(date); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

const toInput = (field, value) => {
  if (value === undefined || value === null) return field.type === 'lines' ? '' : field.default ?? '';
  if (field.type === 'date') return localDay(value);
  if (field.type === 'lines') return value.join('\n');
  return value;
};
const fromInput = (field, value) => {
  if (field.type === 'number') return Number(value);
  // Noon local time keeps the match on the chosen day in nearby time zones.
  if (field.type === 'date') return new Date(`${value}T12:00:00`).toISOString();
  if (field.type === 'lines') return value.split('\n').map((line) => line.trim()).filter(Boolean);
  return value;
};

function Events({ value, onChange }) {
  const edit = (index, key, next) => onChange(value.map((event, i) => (i === index ? { ...event, [key]: next } : event)));
  return (
    <fieldset className="events"><legend>Events</legend>
      {value.map((event, i) => (
        <div className="event-row" key={event._id || i}>
          {[['time', 'Time'], ['type', 'Type'], ['team', 'Team'], ['player', 'Player'], ['description', 'Details']].map(([key, label]) =>
            <input key={key} className="input" required={key !== 'description'} aria-label={`${label}, event ${i + 1}`} placeholder={label} value={event[key] || ''} onChange={(e) => edit(i, key, e.target.value)} />)}
          <button type="button" className="link" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</button>
        </div>))}
      <button type="button" className="btn ghost" onClick={() => onChange([...value, { time: '', type: 'goal', team: '', player: '', description: '' }])}>Add event</button>
    </fieldset>
  );
}

function Input({ field, value, onChange }) {
  const common = { value, required: field.required, onChange: (e) => onChange(e.target.value) };
  if (field.type === 'events') return <Events value={value || []} onChange={onChange} />;
  if (field.type === 'checkbox') return <label className="check"><input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /> {field.label}</label>;
  let control;
  if (field.type === 'select') {
    const options = field.options.includes(value) ? field.options : [value, ...field.options];
    control = <select {...common}>{options.map((o) => <option key={o} value={o}>{o ? o.replace('_', ' ') : 'Not set'}</option>)}</select>;
  } else if (['textarea', 'lines'].includes(field.type)) control = <textarea rows="4" {...common} />;
  else control = <input type={field.type || 'text'} min={field.min} minLength={field.minLength} autoComplete={field.type === 'password' ? 'new-password' : 'off'} {...common} />;
  return <div className={field.full || ['textarea', 'lines'].includes(field.type) ? 'full' : ''}><Field label={field.label}>{control}</Field>{field.hint && <p className="muted hint">{field.hint}</p>}</div>;
}

function Editor({ resource, path, item, rows, isAdmin, onClose, onSaved }) {
  const fields = resource.fields.filter((f) => (item ? !f.createOnly : !f.editOnly) && (isAdmin || !f.adminOnly));
  const [form, setForm] = useState(() => fields.reduce((doc, f) => set(doc, f.name, toInput(f, get(item, f.name))), {}));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    let doc = fields.reduce((next, f) => set(next, f.name, fromInput(f, get(form, f.name))), {});
    const problem = resource.check?.(doc);
    if (problem) return setError(problem);
    if (resource.prepare) doc = resource.prepare(doc, rows, Boolean(item));
    setBusy(true); setError('');
    try {
      await apiRequest(item ? `${path}/${item[resource.key || '_id']}` : path, { method: item ? 'PUT' : 'POST', body: doc });
      toast.success('Saved');
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };
  const title = `${item ? 'Edit' : 'Add'} ${resource.one}`;
  return (
    <Dialog label={title} onClose={onClose}>
      <form className="dialog-body stack" onSubmit={submit}>
        <h2>{title}</h2>
        <div className="form-grid">{fields.filter((f) => !f.hidden).map((f) => <Input key={f.name} field={f} value={get(form, f.name)} onChange={(value) => setForm((old) => set(old, f.name, value))} />)}</div>
        {error && <p className="note error" role="alert">{error}</p>}
        <div className="row"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="btn ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Dialog>
  );
}

export function Confirm({ title, children, action, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } };
  return <Dialog label={title} onClose={onClose}><div className="dialog-body stack"><h2>{title}</h2><p>{children}</p><div className="row"><button className="btn danger" disabled={busy} onClick={run}>{action}</button><button className="btn ghost" onClick={onClose}>Cancel</button></div></div></Dialog>;
}

export default function ResourceManager({ resource, isAdmin, filter }) {
  const path = isAdmin ? resource.path : resource.leaderPath;
  const list = useApi(resource.list || resource.path);
  const [editing, setEditing] = useState(undefined); // undefined: closed, null: new
  const [removing, setRemoving] = useState(null);
  const [search, setSearch] = useState('');
  const rows = ((list.data && (resource.unwrap ? resource.unwrap(list.data) : list.data)) || []).filter(filter || (() => true));
  const shown = rows.filter((r) => resource.row(r).join(' ').toLowerCase().includes(search.trim().toLowerCase()));

  const remove = async () => {
    try {
      await apiRequest(`${path}/${removing[resource.key || '_id']}`, { method: 'DELETE' });
      toast.success('Deleted');
      list.reload();
    } catch (error) { toast.error(error.message); }
    setRemoving(null);
  };

  return (
    <section>
      <div className="toolbar"><h1>{resource.title}</h1><div className="row"><input className="input search" type="search" aria-label={`Search ${resource.title.toLowerCase()}`} placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />{!resource.readOnly && <button className="btn" onClick={() => setEditing(null)}>Add {resource.one}</button>}</div></div>
      {resource.note && <p className="note" style={{ marginBottom: '1rem' }}>{resource.note}</p>}
      <Load from={list}>{() => shown.length ? <ul className="panel list">{shown.map((r) => {
        const [title, detail] = resource.row(r);
        return <li key={r._id} className="admin-row"><div><strong>{title}</strong><p className="muted">{detail}</p></div><div className="row">
          {!resource.readOnly && <button className="link" aria-label={`Edit ${title}`} onClick={() => setEditing(r)}>Edit</button>}<button className="link danger" aria-label={`Delete ${title}`} onClick={() => setRemoving(r)}>Delete</button></div></li>;
      })}</ul> : <p className="state">{search ? 'Nothing matches your search.' : 'Nothing here yet.'}</p>}</Load>
      {editing !== undefined && <Editor resource={resource} path={path} item={editing} rows={rows} isAdmin={isAdmin} onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); list.reload(); }} />}
      {removing && <Confirm title={`Delete this ${resource.one}?`} action="Delete" onConfirm={remove} onClose={() => setRemoving(null)}>“{resource.row(removing)[0]}” will be permanently deleted.</Confirm>}
    </section>
  );
}

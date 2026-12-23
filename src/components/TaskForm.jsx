import { useEffect, useRef, useState } from 'react';
import { COLUMNS } from '../constants.js';

export default function TaskForm({ task, user, users, onSave, onDelete, onClose }) {
  const canManage = user.role !== 'member';
  const [values, setValues] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'medium',
    dueDate: task?.dueDate ?? '',
    assigneeId: task?.assignee?.id ?? (canManage ? '' : user.id),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });
  const canDelete = task && (canManage || task.createdBy?.id === user.id);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...values, assigneeId: values.assigneeId === '' ? null : Number(values.assigneeId) };
      if (!canManage) delete body.assigneeId;
      await onSave(body);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} aria-labelledby="task-form-h">
        <h2 id="task-form-h">{task ? 'Edit task' : 'New task'}</h2>
        <label>
          Title
          <input ref={firstField} value={values.title} onChange={set('title')} maxLength={120} required />
        </label>
        <label>
          Description
          <textarea rows={3} value={values.description} onChange={set('description')} />
        </label>
        <div className="row">
          <label>
            Status
            <select value={values.status} onChange={set('status')}>
              {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label>
            Priority
            <select value={values.priority} onChange={set('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Due date
            <input type="date" value={values.dueDate || ''} onChange={set('dueDate')} />
          </label>
        </div>
        <label>
          Assignee
          {canManage ? (
            <select value={values.assigneeId} onChange={set('assigneeId')}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
            </select>
          ) : (
            <input value={`${user.name} (members can only assign tasks to themselves)`} disabled />
          )}
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          {canDelete && (
            <button type="button" className="danger" onClick={() => onDelete(task)}>Delete</button>
          )}
          <span className="spacer" />
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={busy}>{task ? 'Save changes' : 'Create task'}</button>
        </div>
      </form>
    </div>
  );
}

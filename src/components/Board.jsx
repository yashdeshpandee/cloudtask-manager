import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import TaskCard from './TaskCard.jsx';
import TaskForm from './TaskForm.jsx';
import Team from './Team.jsx';
import { COLUMNS } from '../constants.js';


const ROLE_NOTE = {
  admin: 'You can see and change every task, and manage team roles.',
  manager: 'You can see every task and assign work to anyone.',
  member: 'You see the tasks assigned to you or created by you.',
};

export default function Board({ user, onSignOut }) {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [assignee, setAssignee] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | task
  const [view, setView] = useState('board');
  const [dragOver, setDragOver] = useState(null);

  const canManage = user.role !== 'member';

  const load = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (assignee) params.set('assignee', assignee);
      const [{ tasks }, { users }] = await Promise.all([api(`/tasks?${params}`), api('/users')]);
      setTasks(tasks);
      setUsers(users);
    } catch (err) {
      if (err.status === 401) return onSignOut();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, assignee, onSignOut]);

  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const byColumn = useMemo(() => {
    const groups = Object.fromEntries(COLUMNS.map((c) => [c.id, []]));
    for (const t of tasks) groups[t.status]?.push(t);
    return groups;
  }, [tasks]);

  async function save(values) {
    const isNew = editing === 'new';
    const { task } = await api(isNew ? '/tasks' : `/tasks/${editing.id}`, {
      method: isNew ? 'POST' : 'PATCH',
      body: values,
    });
    setTasks((prev) => (isNew ? [task, ...prev] : prev.map((t) => (t.id === task.id ? task : t))));
    setEditing(null);
  }

  async function move(task, status) {
    if (task.status === status) return;
    const before = tasks;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      const { task: updated } = await api(`/tasks/${task.id}`, { method: 'PATCH', body: { status } });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setTasks(before);
      setError(err.message);
    }
  }

  async function remove(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api(`/tasks/${task.id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  }

  function onDrop(e, status) {
    e.preventDefault();
    setDragOver(null);
    const id = Number(e.dataTransfer.getData('text/plain'));
    const task = tasks.find((t) => t.id === id);
    if (task) move(task, status);
  }

  const openCount = tasks.filter((t) => t.status !== 'done').length;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="logo" aria-hidden="true">✓</span> CloudTask</div>
        <nav className="tabs" aria-label="Views">
          <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>Board</button>
          {canManage && <button className={view === 'team' ? 'on' : ''} onClick={() => setView('team')}>Team</button>}
        </nav>
        <div className="me">
          <span className="who">{user.name}</span>
          <span className={`role role-${user.role}`}>{user.role}</span>
          <button className="ghost" onClick={onSignOut}>Sign out</button>
        </div>
      </header>

      <div className="demo-note">
        <strong>Live demo.</strong> {ROLE_NOTE[user.role]} Sign out and pick another demo account to compare.
      </div>

      {view === 'team' ? (
        <Team user={user} users={users} onChanged={load} />
      ) : (
        <main className="board-wrap">
          <div className="toolbar">
            <div>
              <h1>{canManage ? 'Team board' : 'My tasks'}</h1>
              <p className="sub">{openCount} open · {tasks.length - openCount} done</p>
            </div>
            <div className="controls">
              <input
                type="search"
                placeholder="Search tasks"
                aria-label="Search tasks"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {canManage && (
                <select aria-label="Filter by assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                  <option value="">Everyone</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              )}
              <button className="primary" onClick={() => setEditing('new')}>New task</button>
            </div>
          </div>

          {error && <p className="error banner" role="alert">{error}</p>}

          {loading ? (
            <p className="muted">Loading tasks…</p>
          ) : (
            <div className="columns">
              {COLUMNS.map((col) => (
                <section
                  key={col.id}
                  className={`column ${dragOver === col.id ? 'over' : ''}`}
                  aria-labelledby={`col-${col.id}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(col.id); }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={(e) => onDrop(e, col.id)}
                >
                  <h2 id={`col-${col.id}`}>
                    {col.label} <span className="count">{byColumn[col.id].length}</span>
                  </h2>
                  {byColumn[col.id].length === 0 && (
                    <p className="empty">{col.id === 'done' ? 'Finished tasks land here.' : 'Nothing here. Drag a task in or create one.'}</p>
                  )}
                  {byColumn[col.id].map((task) => (
                    <TaskCard key={task.id} task={task} onOpen={() => setEditing(task)} onMove={move} />
                  ))}
                </section>
              ))}
            </div>
          )}
        </main>
      )}

      {editing && (
        <TaskForm
          task={editing === 'new' ? null : editing}
          user={user}
          users={users}
          onSave={save}
          onDelete={remove}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

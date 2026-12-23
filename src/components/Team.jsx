import { useState } from 'react';
import { api } from '../api.js';

export default function Team({ user, users, onChanged }) {
  const isAdmin = user.role === 'admin';
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  async function changeRole(u, role) {
    setError('');
    try {
      await api(`/users/${u.id}/role`, { method: 'PATCH', body: { role } });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function resetDemo() {
    if (!window.confirm('Reset all tasks to the original demo data?')) return;
    try {
      await api('/users/reset-demo', { method: 'POST' });
      setNote('Demo data restored.');
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="team">
      <div className="toolbar">
        <div>
          <h1>Team</h1>
          <p className="sub">
            {isAdmin ? 'Admins can change roles. Demo accounts keep theirs so everyone can try them.' : 'Managers can see the team and assign work. Only admins change roles.'}
          </p>
        </div>
        {isAdmin && <button className="ghost" onClick={resetDemo}>Reset demo data</button>}
      </div>
      {error && <p className="error banner" role="alert">{error}</p>}
      {note && <p className="ok banner">{note}</p>}
      <table>
        <thead>
          <tr><th>Name</th><th>Email</th><th>Open tasks</th><th>Role</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}{u.id === user.id && <span className="you"> (you)</span>}</td>
              <td>{u.email}</td>
              <td>{u.openTasks ?? 0}</td>
              <td>
                {isAdmin && !u.isDemo ? (
                  <select aria-label={`Role for ${u.name}`} value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                    <option value="member">member</option>
                    <option value="manager">manager</option>
                    <option value="admin">admin</option>
                  </select>
                ) : (
                  <span className={`role role-${u.role}`}>{u.role}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

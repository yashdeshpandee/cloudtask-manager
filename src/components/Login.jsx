import { useState } from 'react';
import { api } from '../api.js';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@cloudtask.dev', can: 'Everything, plus team roles' },
  { role: 'Manager', email: 'manager@cloudtask.dev', can: 'All tasks, assign anyone' },
  { role: 'Member', email: 'member@cloudtask.dev', can: 'Only their own tasks' },
];

export default function Login({ onSignedIn }) {
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const path = mode === 'signin' ? '/auth/login' : '/auth/register';
      onSignedIn(await api(path, { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function demoSignIn(email) {
    setError('');
    setBusy(true);
    try {
      onSignedIn(await api('/auth/login', { method: 'POST', body: { email, password: 'demo1234' } }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="pitch">
        <div className="brand">
          <span className="logo" aria-hidden="true">✓</span> CloudTask Manager
        </div>
        <h1>One board for the whole team, with the right access for each person.</h1>
        <p>
          Sign in with a demo account to see how role-based access changes what you can do. Managers assign work, members
          see only their own tasks, and admins manage the team.
        </p>
        <ul className="facts">
          <li>JWT sign-in, passwords hashed with bcrypt</li>
          <li>Admin, Manager and Member roles enforced on the API</li>
          <li>REST API on Node.js and Express, data in PostgreSQL</li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="signin-h">
        <h2 id="signin-h">Try a demo account</h2>
        <div className="demo-grid">
          {DEMO_ACCOUNTS.map((a) => (
            <button key={a.email} className="demo" onClick={() => demoSignIn(a.email)} disabled={busy}>
              <strong>Sign in as {a.role}</strong>
              <span>{a.can}</span>
            </button>
          ))}
        </div>

        <div className="divider"><span>or use your own account</span></div>

        <form onSubmit={submit} className="form">
          {mode === 'register' && (
            <label>
              Name
              <input value={form.name} onChange={update('name')} autoComplete="name" required />
            </label>
          )}
          <label>
            Email
            <input type="email" value={form.email} onChange={update('email')} autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 8 : undefined}
              required
            />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <p className="switch">
          {mode === 'signin' ? 'New here? ' : 'Already have an account? '}
          <button className="link" onClick={() => { setMode(mode === 'signin' ? 'register' : 'signin'); setError(''); }}>
            {mode === 'signin' ? 'Create a member account' : 'Sign in instead'}
          </button>
        </p>
      </section>
    </main>
  );
}

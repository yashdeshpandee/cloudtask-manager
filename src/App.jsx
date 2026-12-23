import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import Login from './components/Login.jsx';
import Board from './components/Board.jsx';
import Footer from './components/Footer.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then(({ user }) => setUser(user))
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  function handleSignedIn({ token, user }) {
    setToken(token);
    setUser(user);
  }

  function signOut() {
    setToken(null);
    setUser(null);
  }

  if (checking) {
    return <div className="loading">Opening your board…</div>;
  }

  return (
    <div className="shell">
      {user ? <Board user={user} onSignOut={signOut} /> : <Login onSignedIn={handleSignedIn} />}
      <Footer />
    </div>
  );
}

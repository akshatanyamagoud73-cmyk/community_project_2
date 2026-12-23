import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try { const { data } = await api.post('/auth/login', form); signIn(data); navigate(data.user.role === 'admin' ? '/admin' : '/dashboard'); }
    catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setBusy(false); }
  }
  return <section className="auth-layout"><div className="auth-story"><span className="eyebrow">Welcome back</span><h1>A cleaner street is a shared effort.</h1><p>Sign in to follow your reports and see what your community is doing.</p><div className="auth-story-note"><span>✳</span> Your neighborhood is better when every voice can be heard.</div></div>
    <div className="auth-card"><span className="form-kicker">YOUR COMMUNITY ACCOUNT</span><h2>Sign in</h2><p className="form-subtitle">Good to have you back.</p>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={submit} className="form-stack"><label>Email address<input type="email" name="email" autoComplete="email" value={form.email} onChange={update} required /></label><label>Password<input type="password" name="password" autoComplete="current-password" value={form.password} onChange={update} required /></label><button className="button button-primary button-full" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Signing in…</> : <>Sign in <span>↗</span></>}</button></form>
      <p className="auth-switch">New to CleanStreet? <Link to="/register">Create an account</Link></p>
    </div></section>;
}

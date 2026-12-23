import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.password !== form.confirm) { setError('Your passwords do not match.'); return; }
    if (form.password.length < 8) { setError('Choose a password with at least 8 characters.'); return; }
    setBusy(true);
    try { const { confirm, ...payload } = form; const { data } = await api.post('/auth/register', payload); signIn(data); navigate('/dashboard'); }
    catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setBusy(false); }
  }
  return <section className="auth-layout"><div className="auth-story register-story"><span className="eyebrow">Be part of the change</span><h1>Good neighbors make a cleaner place.</h1><p>Create your account and help your local team see what needs attention.</p><div className="auth-story-note"><span>⌖</span> Your reports help turn everyday observations into action.</div></div>
    <div className="auth-card"><span className="form-kicker">JOIN YOUR COMMUNITY</span><h2>Create an account</h2><p className="form-subtitle">It only takes a minute to get started.</p>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={submit} className="form-stack"><label>Full name<input name="name" autoComplete="name" minLength="2" maxLength="100" value={form.name} onChange={update} required /></label><div className="form-row"><label>Email address<input type="email" name="email" autoComplete="email" value={form.email} onChange={update} required /></label><label>Phone number<input type="tel" name="phone" autoComplete="tel" minLength="7" maxLength="25" value={form.phone} onChange={update} required /></label></div><div className="form-row"><label>Password<input type="password" name="password" autoComplete="new-password" minLength="8" maxLength="72" value={form.password} onChange={update} required /><small>Use at least 8 characters.</small></label><label>Confirm password<input type="password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} required /></label></div><button className="button button-primary button-full" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Creating account…</> : <>Create my account <span>↗</span></>}</button></form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </div></section>;
}

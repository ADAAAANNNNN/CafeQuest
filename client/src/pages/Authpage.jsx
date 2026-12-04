import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const field = "w-full rounded-xl border border-coffee-200 bg-white px-4 py-3 text-sm text-coffee-900 placeholder:text-coffee-500/60 focus:border-coffee-500";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

export default function AuthPage({ mode, setUser }) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');
    if (mode === 'register' && form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      setBusy(false);
      return;
    }
    try {
      if (mode === 'register') {
        await api.post('/auth/register', { firstName: form.firstName, lastName: form.lastName, email: form.email, password: form.password });
      }
      const { data } = await api.post('/auth/login', { email: form.email, password: form.password });
      
      localStorage.setItem('cafequest_token', data.token);
      localStorage.setItem('cafequest_user', JSON.stringify(data.user));
      setUser(data.user);
      
      if (data.user.role === 'admin') nav('/admin');
      else if (data.user.role === 'seller') nav('/seller');
      else nav('/');
      
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to continue. Check your server connection.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
      <div className="flex flex-col justify-center">
        <p className="text-xs font-black uppercase tracking-[.2em] text-coffee-500">Welcome to your next favorite place</p>
        <h1 className="mt-4 text-5xl font-black leading-tight">Good things start with a good cup.</h1>
        <p className="mt-5 leading-7 text-coffee-600">Create an account to share café experiences, write reviews, and keep your discoveries close.</p>
      </div>
      <form onSubmit={submit} className={`${card} p-7 md:p-9`}>
        <h2 className="text-2xl font-black">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <p className="mt-2 text-sm text-coffee-500">{mode === 'login' ? 'Log in to continue your CafeQuest.' : 'Customer accounts are open to everyone.'}</p>
        
        {mode === 'register' && (
          <div className="mt-6 grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold">First name<input className={`${field} mt-2`} required value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} /></label>
            <label className="block text-sm font-bold">Last name<input className={`${field} mt-2`} required value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} /></label>
          </div>
        )}
        
        <label className="mt-4 block text-sm font-bold">Email<input className={`${field} mt-2`} type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label className="mt-4 block text-sm font-bold">Password<input className={`${field} mt-2`} type="password" minLength="8" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
        
        {mode === 'register' && (
          <label className="mt-4 block text-sm font-bold">Repeat Password<input className={`${field} mt-2`} type="password" minLength="8" required value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} /></label>
        )}
        
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className={`${btn} mt-6 w-full`}>{busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <p className="mt-5 text-center text-sm text-coffee-500">
          {mode === 'login' ? "Don't have an account?" : 'Already registered?'} <button type="button" className="font-bold text-coffee-900 underline" onClick={() => nav(mode === 'login' ? '/register' : '/login')}>{mode === 'login' ? 'Sign up' : 'Log in'}</button>
        </p>
      </form>
    </div>
  );
}
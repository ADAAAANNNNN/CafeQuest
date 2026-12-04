import { useState } from 'react';
import api from '../services/api';

const field = "w-full rounded-xl border border-coffee-200 bg-white px-4 py-3 text-sm text-coffee-900 placeholder:text-coffee-500/60 focus:border-coffee-500";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

export default function ProfilePage({ user, setUser, notify }) {
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });

  if (!user || !['customer', 'seller'].includes(user.role)) {
    return <div className="mx-auto max-w-3xl px-5 py-20">Please log in with a customer or seller account to edit your profile.</div>;
  }

  const save = async e => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user);
      localStorage.setItem('cafequest_user', JSON.stringify(data.user));
      notify('Profile updated.');
    } catch (e) { notify(e.response?.data?.message || 'Could not update profile.'); }
  };

  const change = async e => {
    e.preventDefault();
    try {
      await api.put('/auth/password', password);
      setPassword({ currentPassword: '', newPassword: '' });
      notify('Password changed successfully.');
    } catch (e) { notify(e.response?.data?.message || 'Could not change password.'); }
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-14">
      <p className="text-xs font-black uppercase tracking-widest text-coffee-500">Account settings</p>
      <h1 className="mt-2 text-4xl font-black">Your profile</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <form onSubmit={save} className={`${card} p-6`}>
          <h2 className="text-xl font-black">Personal details</h2>
          <label className="mt-5 block text-sm font-bold">Full name<input className={`${field} mt-2`} required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label className="mt-4 block text-sm font-bold">Email<input className={`${field} mt-2`} type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
          <button className={`${btn} mt-6 w-full`}>Save profile</button>
        </form>
        
        <form onSubmit={change} className={`${card} p-6`}>
          <h2 className="text-xl font-black">Change password</h2>
          <label className="mt-5 block text-sm font-bold">Current password<input className={`${field} mt-2`} type="password" required value={password.currentPassword} onChange={e => setPassword({ ...password, currentPassword: e.target.value })} /></label>
          <label className="mt-4 block text-sm font-bold">New password<input className={`${field} mt-2`} type="password" minLength="8" required value={password.newPassword} onChange={e => setPassword({ ...password, newPassword: e.target.value })} /></label>
          <p className="mt-2 text-xs text-coffee-500">Use at least 8 characters.</p>
          <button className={`${btn} mt-6 w-full`}>Update password</button>
        </form>
      </div>
    </div>
  );
}
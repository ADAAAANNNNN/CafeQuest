import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Coffee, UserRound, Store, MessageCircle, Plus, Trash2, Search } from 'lucide-react';
import api from '../services/api';

const field = "w-full rounded-xl border border-coffee-200 bg-white px-4 py-3 text-sm text-coffee-900 placeholder:text-coffee-500/60 focus:border-coffee-500";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

export default function AdminPage({ user, notify }) {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [cafes, setCafes] = useState([]);
  const [users, setUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  
  const [cafeName, setCafeName] = useState('');
  const [seller, setSeller] = useState({ name: '', email: '', password: '', cafe_id: '' });
  
  // Search states
  const [userSearch, setUserSearch] = useState('');
  const [cafeSearch, setCafeSearch] = useState('');

  const load = async () => {
    try {
      const [s, c, u, r] = await Promise.all([
        api.get('/admin/overview'), 
        api.get('/admin/cafes'), 
        api.get('/admin/users'),
        api.get('/admin/reviews')
      ]);
      setStats(s.data); 
      setCafes(c.data); 
      setUsers(u.data); 
      setReviews(r.data);
    } catch (e) { notify(e.response?.data?.message || 'Could not load admin dashboard.'); }
  };

  useEffect(() => { if (user?.role === 'admin') load(); }, []);

  // 1. Filter accounts (Exclude sellers, only show customers and admins)
  const filteredUsers = useMemo(() => {
    const nonSellers = users.filter(u => u.role !== 'seller');
    if (!userSearch) return nonSellers;
    const lowerSearch = userSearch.toLowerCase();
    return nonSellers.filter(u => 
      u.name.toLowerCase().includes(lowerSearch) || 
      u.email.toLowerCase().includes(lowerSearch) || 
      u.role.toLowerCase().includes(lowerSearch)
    );
  }, [users, userSearch]);

  // 2. Filter cafes by cafe name OR seller name/email
  const filteredCafes = useMemo(() => {
    if (!cafeSearch) return cafes;
    const lowerSearch = cafeSearch.toLowerCase();
    return cafes.filter(c => 
      c.name.toLowerCase().includes(lowerSearch) || 
      (c.seller_name && c.seller_name.toLowerCase().includes(lowerSearch)) ||
      (c.seller_email && c.seller_email.toLowerCase().includes(lowerSearch))
    );
  }, [cafes, cafeSearch]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-4xl px-5 py-20">
        <h1 className="text-3xl font-black">Admin access only</h1>
        <Link className={`${btn} mt-5`} to="/login">Log in</Link>
      </div>
    );
  }

  const createCafe = async e => {
    e.preventDefault();
    try {
      await api.post('/admin/cafes', { name: cafeName });
      setCafeName('');
      notify('Café name created. Next, assign a seller account.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not create café.'); }
  };

  const createSeller = async e => {
    e.preventDefault();
    try {
      await api.post('/admin/sellers', seller);
      setSeller({ name: '', email: '', password: '', cafe_id: '' });
      notify('Seller account created and assigned.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not create seller.'); }
  };

  const del = async (path, label) => {
    if (!confirm(`Delete this ${label}? This action cannot be undone.`)) return;
    try {
      await api.delete(path);
      notify(`${label} deleted.`);
      load();
    } catch (e) { notify(e.response?.data?.message || `Could not delete ${label}.`); }
  };

  const tabs = [
    ['overview', 'Overview'], 
    ['cafes', 'Cafés & sellers'], 
    ['users', 'Accounts'],
    ['reviews', 'Reviews']
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-coffee-500">Control center</p>
        <h1 className="mt-2 text-4xl font-black">Admin dashboard</h1>
        <p className="mt-2 text-coffee-500">Manage café listings, seller assignments, customer accounts, and platform activity.</p>
      </div>
      
      <div className="mt-8 flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`rounded-xl px-4 py-3 text-sm font-bold ${tab === id ? 'bg-coffee-900 text-white' : 'bg-white text-coffee-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Cafés', stats.cafes, Coffee, 'cafes'],
              ['Customers', stats.users, UserRound, 'users'],
              ['Sellers', stats.sellers, Store, 'cafes'], // Sellers redirect to cafes tab
              ['Reviews', stats.reviews, MessageCircle, 'reviews']
            ].map(([label, value, Icon, targetTab]) => (
              <div key={label} onClick={() => setTab(targetTab)} className={`${card} p-6 cursor-pointer hover:bg-coffee-50 transition`}>
                <div className="flex items-center justify-between text-coffee-500">
                  <span className="text-sm font-semibold">{label}</span><Icon />
                </div>
                <p className="mt-4 text-4xl font-black">{value ?? '—'}</p>
              </div>
            ))}
          </div>
          <div className={`${card} mt-6 p-6`}>
            <h2 className="text-xl font-black">Quick actions</h2>
            <p className="mt-2 text-sm text-coffee-500">Create the café name first, then create and assign its seller account.</p>
            <button className={`${btn} mt-4`} onClick={() => setTab('cafes')}><Plus size={16} /> Manage cafés</button>
          </div>
        </>
      )}

      {tab === 'cafes' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <form onSubmit={createCafe} className={`${card} p-6`}>
            <h2 className="text-xl font-black">Create café</h2>
            <p className="mt-1 text-sm text-coffee-500">Admin enters only the café name. The assigned seller completes the rest.</p>
            <label className="mt-5 block text-sm font-bold">Café name<input className={`${field} mt-2`} required value={cafeName} onChange={e => setCafeName(e.target.value)} placeholder="e.g. The Daily Grind" /></label>
            <button className={`${btn} mt-5`}>Create café name</button>
          </form>
          
          <form onSubmit={createSeller} className={`${card} p-6`}>
            <h2 className="text-xl font-black">Create seller account</h2>
            <p className="mt-1 text-sm text-coffee-500">Assign one seller account to one café.</p>
            <label className="mt-4 block text-sm font-bold">Seller full name<input className={`${field} mt-2`} required value={seller.name} onChange={e => setSeller({ ...seller, name: e.target.value })} /></label>
            <label className="mt-3 block text-sm font-bold">Seller email<input className={`${field} mt-2`} type="email" required value={seller.email} onChange={e => setSeller({ ...seller, email: e.target.value })} /></label>
            <label className="mt-3 block text-sm font-bold">Temporary password<input className={`${field} mt-2`} type="password" minLength="8" required value={seller.password} onChange={e => setSeller({ ...seller, password: e.target.value })} /></label>
            <label className="mt-3 block text-sm font-bold">Assign café
              <select className={`${field} mt-2`} required value={seller.cafe_id} onChange={e => setSeller({ ...seller, cafe_id: e.target.value })}>
                <option value="">Choose an unassigned café</option>
                {cafes.filter(c => !c.seller_id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <button className={`${btn} mt-5`}>Create seller account</button>
          </form>
          
          <div className={`${card} p-6 lg:col-span-2`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <h2 className="text-xl font-black">Café records & Sellers</h2>
              
              {/* Search Bar for Cafes/Sellers */}
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search café or seller..." 
                  className={`${field} pl-10`}
                  value={cafeSearch}
                  onChange={e => setCafeSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3">
              {filteredCafes.length > 0 ? filteredCafes.map(c => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-coffee-100 p-4">
                  <div>
                    <b>{c.name}</b>
                    <p className="mt-1 text-xs text-coffee-500">
                      {c.seller_name ? `Seller: ${c.seller_name} (${c.seller_email})` : 'No seller assigned'} · {c.is_published ? 'Published' : 'Draft'}
                    </p>
                  </div>
                  <button onClick={() => del(`/admin/cafes/${c.id}`, 'café')} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={17} /></button>
                </div>
              )) : (
                <p className="text-sm text-coffee-500 p-4 text-center">No records found matching "{cafeSearch}".</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className={`${card} mt-6 overflow-hidden`}>
          <div className="border-b border-coffee-100 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-xl font-black">Customer & Admin Accounts</h2>
            
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee-400" size={18} />
              <input 
                type="text" 
                placeholder="Search by name, email, or role..." 
                className={`${field} pl-10`}
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="divide-y divide-coffee-100">
            {filteredUsers.length > 0 ? filteredUsers.map(u => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <b>{u.name}</b>
                  <p className="text-sm text-coffee-500">{u.email} · <span className="uppercase text-xs font-bold">{u.role}</span></p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-coffee-50 px-3 py-1 text-xs font-bold">{u.is_active ? 'Active' : 'Inactive'}</span>
                  {u.role !== 'admin' && (
                    <button onClick={() => del(`/admin/users/${u.id}`, 'account')} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={17} /></button>
                  )}
                </div>
              </div>
            )) : (
              <p className="p-8 text-center text-coffee-500">No accounts found matching "{userSearch}".</p>
            )}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className={`${card} mt-6 overflow-hidden`}>
          <div className="border-b border-coffee-100 p-5">
            <h2 className="text-xl font-black">All Reviews</h2>
          </div>
          <div className="divide-y divide-coffee-100">
            {reviews.length > 0 ? reviews.map(r => (
              <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 p-5">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <b className="text-coffee-900">{r.customer_name}</b>
                    <span className="text-xs text-coffee-400">on</span>
                    <b className="text-coffee-900">{r.cafe_name}</b>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500 mb-2">
                    {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                  </div>
                  {r.title && <h4 className="font-bold text-sm text-coffee-800 mb-1">{r.title}</h4>}
                  <p className="text-sm text-coffee-600">{r.comment}</p>
                </div>
                <button onClick={() => del(`/admin/reviews/${r.id}`, 'review')} className="rounded-lg p-2 text-red-600 hover:bg-red-50 shrink-0"><Trash2 size={17} /></button>
              </div>
            )) : (
              <p className="p-8 text-center text-coffee-500">No reviews found.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
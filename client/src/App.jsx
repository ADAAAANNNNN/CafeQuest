import { useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';

// Import Components
import Navbar from './components/Navbar';

// Import Pages
import FavoritesPage from './pages/FavoritesPage'; 
import Home from './pages/Home';
import AuthPage from './pages/Authpage';
import CafePage from './pages/CafePage';
import ProfilePage from './pages/ProfilePage';
import SellerPage from './pages/SellerPage';
import AdminPage from './pages/AdminPage';

const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cafequest_user')); } catch { return null; }
  });
  const [toast, setToast] = useState('');

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3200);
  };

  return (
    <div className="min-h-screen bg-coffee-50 flex flex-col font-sans text-coffee-900">
      
      <Navbar user={user} setUser={setUser} />
      
      <main className="min-h-[75vh] flex-grow">
        <Routes>
          <Route path="/" element={<Home user={user} notify={notify} />} />
          <Route path="/login" element={<AuthPage mode="login" setUser={setUser} />} />
          <Route path="/register" element={<AuthPage mode="register" setUser={setUser} />} />
          <Route path="/cafes/:id" element={<CafePage user={user} notify={notify} />} />
          <Route path="/profile" element={<ProfilePage user={user} setUser={setUser} notify={notify} />} />
          <Route path="/seller" element={<SellerPage user={user} notify={notify} />} />
          <Route path="/admin" element={<AdminPage user={user} notify={notify} />} />
          <Route path="/favorites" element={<FavoritesPage user={user} notify={notify} />} />
          <Route path="*" element={
            <div className="mx-auto max-w-4xl px-5 py-24 text-center">
              <h1 className="text-3xl font-black">Page not found</h1>
              <Link className={btn + ' mt-5'} to="/">Back to discover</Link>
            </div>
          } />
        </Routes>
      </main>

      <footer className="border-t border-coffee-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-8 text-sm text-coffee-500 sm:flex-row">
          <span>© {new Date().getFullYear()} CafeQuest. Find your corner.</span>
          <span>Good coffee. Better decisions.</span>
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-coffee-900 px-5 py-4 text-sm font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
      
    </div>
  );
}
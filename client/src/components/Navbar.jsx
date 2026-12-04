import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Coffee, UserRound, Store, ShieldCheck, LogOut, Heart } from 'lucide-react';

const softBtn = "inline-flex items-center justify-center gap-2 rounded-xl border border-coffee-200 bg-white px-4 py-2.5 text-sm font-semibold text-coffee-800 hover:bg-coffee-50";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";

export default function Navbar({ user, setUser }) {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem('cafequest_token');
    localStorage.removeItem('cafequest_user');
    setUser(null);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-coffee-100 bg-coffee-50/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
                <Link to="/" className="flex items-center gap-2 text-2xl font-black tracking-tight text-coffee-900">
          CafeQuest<span className="text-coffee-500">.</span>
        </Link>
        
        <nav className="hidden items-center gap-7 text-sm font-semibold text-coffee-700 md:flex">
          <NavLink to="/" className="hover:text-coffee-900">Discover</NavLink>
          <a href="/#how" className="hover:text-coffee-900">How it works</a>
          <a href="/#decide" className="hover:text-coffee-900">Help Me Decide</a>
        </nav>
        
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden text-sm font-semibold text-coffee-700 sm:inline">{user.name}</span>
              
              {['customer', 'seller'].includes(user.role) && (
                <Link className={softBtn} to="/profile"><UserRound size={16} /> Profile</Link>
              )}
              
              {user.role === 'customer' && (
                <Link to="/favorites" className={softBtn}>
                  <Heart size={16} /> Favorites
                </Link>
              )}

              {user.role === 'seller' && (
                <Link className={softBtn} to="/seller"><Store size={16} /> Seller</Link>
              )}
              
              {user.role === 'admin' && (
                <Link className={softBtn} to="/admin"><ShieldCheck size={16} /> Admin</Link>
              )}
              
              <button className={softBtn} onClick={logout}>
                <LogOut size={16} /><span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={softBtn}>Log in</Link>
              <Link to="/register" className={btn}>Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
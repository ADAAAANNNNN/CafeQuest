import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api from '../services/api';
import CafeCard from '../components/CafeCard';

export default function FavoritesPage({ user, notify }) {
  const [cafes, setCafes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const { data } = await api.get('/cafes/favorites/list');
        setCafes(data);
      } catch (err) {
        notify(err.response?.data?.message || 'Could not load favorites.');
      } finally {
        setLoading(false);
      }
    };
    
    if (user) loadFavorites();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-24 text-center">
        <h1 className="text-3xl font-black mb-4">Please log in to view your favorites.</h1>
        <Link className="inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700" to="/login">
          Log in
        </Link>
      </div>
    );
  }

  if (loading) return <div className="mx-auto max-w-7xl px-5 py-20 text-center text-coffee-500">Loading your favorites...</div>;

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-red-50 text-red-500 rounded-full">
          <Heart size={28} className="fill-current" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-coffee-900">Your Favorite Cafés</h1>
          <p className="text-coffee-500 mt-1">All the places you've saved for your next coffee run.</p>
        </div>
      </div>

      {cafes.length === 0 ? (
        <div className="rounded-3xl border border-coffee-100 bg-white p-12 text-center shadow-soft">
          <Heart className="mx-auto text-coffee-200 mb-4" size={48} />
          <h3 className="text-xl font-black text-coffee-900">No favorites yet</h3>
          <p className="mt-2 text-coffee-500 mb-6">Looks like you haven't saved any cafés. Start exploring to find your new favorite spot!</p>
          <Link to="/" className="inline-flex items-center justify-center rounded-xl bg-coffee-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700">
            Discover Cafés
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cafes.map(cafe => <CafeCard key={cafe.id} cafe={cafe} />)}
        </div>
      )}
    </div>
  );
}
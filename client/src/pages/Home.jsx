import { useState, useEffect, useMemo } from 'react';
import { Search, ArrowRight, Coffee, MapPin } from 'lucide-react';
import api from '../services/api';
import CafeCard from '../components/CafeCard';

const field = "w-full rounded-xl border border-coffee-200 bg-white px-4 py-3 text-sm text-coffee-900 placeholder:text-coffee-500/60 focus:border-coffee-500";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

export default function Home({ user, notify }) {
  const [cafes, setCafes] = useState([]);
  const [search, setSearch] = useState('');
  const [wifi, setWifi] = useState(false);
  const [restroomFilter, setRestroomFilter] = useState(false);
  const [ambience, setAmbience] = useState('');
  
  const [budget, setBudget] = useState('Any');
  const [purpose, setPurpose] = useState('Studying');
  const [needs, setNeeds] = useState(false);
  const [needsRestroom, setNeedsRestroom] = useState(false);
  const [nearby, setNearby] = useState(false);
  
  const [coords, setCoords] = useState(null);
  const [recommend, setRecommend] = useState(false);
  const [loading, setLoading] = useState(true);

    const loadAllCafes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/cafes', { 
        params: { 
          wifi: wifi ? 'true' : undefined, 
          restroom: restroomFilter ? 'true' : undefined,
          ambience: ambience || undefined 
        } 
      });
      console.log("Data received from backend:", data); // <--- ADD THIS
      setCafes(data);
    } catch (e) {
      console.error("Error fetching cafes:", e); // <--- ADD THIS
      notify(e.response?.data?.message || 'Could not load cafés. Check the backend connection.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadAllCafes(); }, [wifi, restroomFilter, ambience]);

  const filtered = useMemo(() => {
    if (!search) return cafes;
    return cafes.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
  }, [cafes, search]);

  const decide = () => {
    setRecommend(true);
    if (nearby && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        p => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => notify('Location permission was not granted. Showing other matches instead.')
      );
    }
  };

  const matches = useMemo(() => {
    let list = [...filtered];
    if (budget !== 'Any') { 
      const userMaxBudget = Number(budget); 
      list = list.filter(c => {
        if (!c.price_min && !c.price_max) return true;
        const cafeMin = Number(c.price_min) || 0;
        const cafeMax = Number(c.price_max) || userMaxBudget + 1;
        return cafeMin <= userMaxBudget || (userMaxBudget >= cafeMin && userMaxBudget <= cafeMax);
      }); 
    }
    if (purpose) list = list.filter(c => !c.suitable_for || JSON.stringify(c.suitable_for).toLowerCase().includes(purpose.toLowerCase()));
    if (needs) list = list.filter(c => c.wifi_available && c.power_outlets);
    if (needsRestroom) list = list.filter(c => c.has_restroom);
    if (coords) list.sort((a, b) => distance(coords, a) - distance(coords, b));
    return list.slice(0, 3);
  }, [filtered, budget, purpose, needs, needsRestroom, coords]);

  const isSearching = search.trim().length > 0;

  return (
    <div>
      {/* Hero Section */}
      <section className="relative w-full min-h-[600px] md:min-h-[700px] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            className="w-full h-full object-cover" 
            src="https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=1600" 
            alt="Warm café interior" 
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-16 md:py-24">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-white">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Your next café is closer than you think
            </p>
            
            <h1 className="max-w-2xl text-5xl font-black leading-[1.06] tracking-tight text-white md:text-7xl">
              A little less scrolling. <span className="text-coffee-200">A lot more sipping.</span>
            </h1>
            
            <p className="mt-6 max-w-xl text-lg leading-8 text-gray-200">
              Discover cafés that fit your mood, budget, and plans. Find your perfect spot without the decision fatigue.
            </p>
            
            <div className="mt-8 flex max-w-xl flex-col gap-3 rounded-2xl bg-white p-3 shadow-2xl sm:flex-row">
              <div className="flex flex-1 items-center gap-3 px-3">
                <Search className="text-coffee-500" />
                <input 
                  className="w-full py-2 outline-none text-coffee-900" 
                  placeholder="Search café name..." 
                  value={search} 
                  onChange={e => setSearch(e.target.value)} 
                />
              </div>
              <button className={btn} onClick={loadAllCafes}>
                Explore cafés <ArrowRight size={16} />
              </button>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-white">
              <span className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 flex items-center gap-2">
                <Coffee size={14} /> Curated discovery
              </span>
              <span className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 flex items-center gap-2">
                <MapPin size={14} /> Nearby spots
              </span>
              <span className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 flex items-center gap-2">
                ⭐ Real reviews
              </span>
            </div>
          </div>
        </div>
      </section>

      {!isSearching && (
        <>
          <section id="how" className="bg-white py-20 border-b border-coffee-100">
            <div className="mx-auto max-w-7xl px-5 text-center">
              <p className="text-xs font-black uppercase tracking-[.2em] text-coffee-500">How it works</p>
              <h2 className="mt-2 text-3xl font-black text-coffee-900 md:text-4xl">Three steps to your perfect cup</h2>
              <p className="mt-3 text-coffee-600 max-w-2xl mx-auto">Stop endlessly scrolling through lists. CafeQuest is designed to help you find your next favorite spot in seconds.</p>

              <div className="mt-12 grid gap-8 md:grid-cols-3">
                <div className="flex flex-col items-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-coffee-50 text-coffee-900 mb-5 shadow-sm">
                    <Search size={28} />
                  </div>
                  <h3 className="text-xl font-black mb-2">1. Tell us your mood</h3>
                  <p className="text-sm text-coffee-500 leading-relaxed">Looking for a quiet study spot? A lively place to hang out? Set your budget and vibe.</p>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-coffee-50 text-coffee-900 mb-5 shadow-sm">
                    <Coffee size={28} />
                  </div>
                  <h3 className="text-xl font-black mb-2">2. Let us decide</h3>
                  <p className="text-sm text-coffee-500 leading-relaxed">Use our signature "Help Me Decide" tool to instantly filter out the noise and get your top 3 matches.</p>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-coffee-50 text-coffee-900 mb-5 shadow-sm">
                    <MapPin size={28} />
                  </div>
                  <h3 className="text-xl font-black mb-2">3. Sip & enjoy</h3>
                  <p className="text-sm text-coffee-500 leading-relaxed">Get directions, check the menu, and head straight to your new favorite cafe without the decision fatigue.</p>
                </div>
              </div>
            </div>
          </section>

          <section id="decide" className="mx-auto max-w-7xl px-5 py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[.2em] text-coffee-500">Signature feature</p>
                <h2 className="mt-2 text-3xl font-black text-coffee-900 md:text-4xl">Can't decide? We'll help.</h2>
                <p className="mt-2 text-coffee-600">Answer a few quick questions and get your top three café matches.</p>
              </div>
              <span className="rounded-full bg-coffee-100 px-4 py-2 text-xs font-bold text-coffee-700">HELP ME DECIDE</span>
            </div>
            
            <div className={`${card} grid gap-7 p-6 md:grid-cols-2 md:p-8`}>
              <div>
                <label className="mb-2 block text-sm font-bold">What's your budget?</label>
                <select className={field} value={budget} onChange={e => setBudget(e.target.value)}>
                  <option>Any</option>
                  <option value="150">Up to ₱150</option>
                  <option value="250">Up to ₱250</option>
                  <option value="400">Up to ₱400</option>
                  <option value="600">Up to ₱600</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold">What ambiance do you like?</label>
                <select className={field} value={ambience} onChange={e => setAmbience(e.target.value)}>
                  <option value="">Any atmosphere</option>
                  {['Cozy', 'Minimalist', 'Quiet', 'Lively', 'Rustic', 'Modern'].map(x => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold">What are you planning to do?</label>
                <select className={field} value={purpose} onChange={e => setPurpose(e.target.value)}>
                  {['Studying', 'Working', 'Dating', 'Hanging out', 'Solo time'].map(x => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div className="flex flex-col justify-end gap-3">
                <label className="flex items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={needs} onChange={e => setNeeds(e.target.checked)} className="h-4 w-4 accent-coffee-900" /> I need Wi-Fi and power outlets
                </label>
                <label className="flex items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={needsRestroom} onChange={e => setNeedsRestroom(e.target.checked)} className="h-4 w-4 accent-coffee-900" /> Must have a restroom
                </label>
                <label className="flex items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={nearby} onChange={e => setNearby(e.target.checked)} className="h-4 w-4 accent-coffee-900" /> Prioritize cafés near my location
                </label>
              </div>
              <div className="md:col-span-2">
                <button className={btn} onClick={decide}>Find my top 3 cafés <ArrowRight size={16} /></button>
              </div>
            </div>
            
            {recommend && (
              <div className="mt-8">
                <h3 className="mb-4 text-xl font-black">Your suggested cafés</h3>
                {matches.length ? (
                  <div className="grid gap-5 md:grid-cols-3">
                    {matches.map(c => <CafeCard key={c.id} cafe={c} reason={reason(c, { budget, purpose, needs, needsRestroom, coords })} />)}
                  </div>
                ) : (
                  <p className="rounded-2xl bg-white p-6 text-coffee-600">No exact matches yet. Try widening your budget or preferences.</p>
                )}
              </div>
            )}
          </section>
        </>
      )}

      <section className={`mx-auto max-w-7xl px-5 pb-20 ${isSearching ? 'pt-12' : ''}`}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-coffee-500">
              {isSearching ? 'Search Results' : 'Explore'}
            </p>
            <h2 className="mt-2 text-3xl font-black">
              {isSearching ? `Cafés matching "${search}"` : 'Cafés worth the detour'}
            </h2>
          </div>
          
          {!isSearching && (
            <div className="flex flex-wrap gap-2">
              <select className="rounded-xl border border-coffee-200 bg-white px-3 py-2 text-sm" value={ambience} onChange={e => setAmbience(e.target.value)}>
                <option value="">All vibes</option>
                {['Cozy', 'Minimalist', 'Quiet', 'Lively', 'Rustic', 'Modern'].map(x => <option key={x}>{x}</option>)}
              </select>
              <label className="flex items-center gap-2 rounded-xl border border-coffee-200 bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={wifi} onChange={e => setWifi(e.target.checked)} /> Wi-Fi
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-coffee-200 bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={restroomFilter} onChange={e => setRestroomFilter(e.target.checked)} /> Restroom
              </label>
            </div>
          )}
        </div>
        
        {loading ? (
          <p className="py-12 text-center text-coffee-500">Loading cafés...</p>
        ) : filtered.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(c => <CafeCard key={c.id} cafe={c} />)}
          </div>
        ) : (
          <div className={`${card} p-12 text-center`}>
            <Coffee className="mx-auto text-coffee-300" size={36} />
            <h3 className="mt-4 text-xl font-black">No cafés found</h3>
            <p className="mt-2 text-sm text-coffee-500">
              We couldn't find any cafés matching your criteria. Try adjusting your filters.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function distance(pos, c) {
  if (!c.latitude || !c.longitude) return Number.MAX_SAFE_INTEGER;
  const rad = x => x * Math.PI / 180;
  const dLat = rad(Number(c.latitude) - pos.lat), dLon = rad(Number(c.longitude) - pos.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(pos.lat)) * Math.cos(rad(Number(c.latitude))) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function reason(c, p) {
  const bits = [];
  if (p.needs && c.wifi_available && c.power_outlets) bits.push('Wi-Fi and outlets available');
  if (p.needsRestroom && c.has_restroom) bits.push('Restroom available');
  if (p.purpose) bits.push(`listed for ${p.purpose.toLowerCase()}`);
  if (p.coords && c.latitude && c.longitude) bits.push(`${distance(p.coords, c).toFixed(1)} km from you`);
  if (c.ambience) bits.push(`${Array.isArray(c.ambience) ? c.ambience[0] : c.ambience} atmosphere`);
  return bits.slice(0, 3).join(' · ') || 'A café to explore based on your preferences.';
}
import { Link } from 'react-router-dom';
import { MapPin, Wifi, Zap, Star, ArrowRight, Coffee } from 'lucide-react';
import { imageUrl } from '../services/api';

const money = (n) => `₱${Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

function checkIsOpen(openingHours) {
  if (!openingHours || Object.keys(openingHours).length === 0) return null;
  const now = new Date();
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDay = days[now.getDay()];
  const todayHours = openingHours[currentDay];
  if (!todayHours) return false;

  try {
    const [openStr, closeStr] = todayHours.split('–').map(s => s.trim());
    if (!openStr || !closeStr) return null;

    const parseTime = (timeStr) => {
      const [time, modifier] = timeStr.split(' ');
      let [hours, minutes] = time.split(':').map(Number);
      if (hours === 12) hours = 0;
      if (modifier === 'PM') hours += 12;
      return hours * 60 + minutes;
    };

    const openMins = parseTime(openStr);
    const closeMins = parseTime(closeStr);
    const currentMins = now.getHours() * 60 + now.getMinutes();

    if (closeMins < openMins) return currentMins >= openMins || currentMins <= closeMins;
    return currentMins >= openMins && currentMins <= closeMins;
  } catch (e) {
    return null;
  }
}

export default function CafeCard({ cafe, reason: why }) {
  const displayImage = 
    cafe.gallery_images && cafe.gallery_images.length > 0 
      ? imageUrl(cafe.gallery_images[0].image_url) 
      : (imageUrl(cafe.cover_image) || null);

  let ambienceText = 'New discovery';
  if (cafe.ambience) {
    let arr = cafe.ambience;
    if (typeof arr === 'string') {
      try { arr = JSON.parse(arr); } catch { arr = cafe.ambience; }
    }
    ambienceText = Array.isArray(arr) ? arr[0] : arr;
  }

  const isOpen = checkIsOpen(cafe.opening_hours);

  let priceText = 'Price details soon';
  if (cafe.price_min && cafe.price_max) {
    priceText = `${money(cafe.price_min)} – ${money(cafe.price_max)}`;
  } else if (cafe.price_min) {
    priceText = `Starts at ${money(cafe.price_min)}`;
  } else if (cafe.price_max) {
    priceText = `Up to ${money(cafe.price_max)}`;
  }

  return (
    <Link to={`/cafes/${cafe.id}`} className={`${card} group flex flex-col h-full overflow-hidden transition hover:-translate-y-1 hover:shadow-xl`}>
      {/* Image Section */}
      <div className="relative h-52 shrink-0 overflow-hidden bg-gray-100">
        {displayImage ? (
          <img 
            src={displayImage} 
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105" 
            alt={cafe.name} 
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-gray-300 bg-gray-100">
            <Coffee size={48} />
          </div>
        )}
        
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-coffee-800">
          {ambienceText}
        </span>

        {isOpen !== null && (
          <span className={`absolute right-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${isOpen ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
            {isOpen ? 'Open Now' : 'Closed'}
          </span>
        )}
      </div>
      
      {/* Content Section */}
      <div className="p-5 flex flex-col flex-grow">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-black">{cafe.name}</h3>
          <span className="flex items-center gap-1 text-sm font-bold shrink-0">
            <Star size={15} className="fill-amber-400 text-amber-400" /> 
            {Number(cafe.average_rating || 0).toFixed(1)}
          </span>
        </div>
        
        <p className="mt-2 flex items-center gap-1 text-sm text-coffee-500">
          <MapPin size={14} /> {cafe.city || cafe.address || 'Location not added yet'}
        </p>
        
        {/* FIXED HEIGHT: min-h-[3rem] ensures it always takes up 2 lines of space */}
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-coffee-600 min-h-[3rem]">
          {why || cafe.description || 'Explore the menu, atmosphere, and details.'}
        </p>
        
        {/* Tags Section: mt-auto pushes this to the bottom, aligning across all cards */}
        <div className="mt-auto pt-4 flex flex-wrap gap-2">
          {cafe.wifi_available ? <span className="rounded-full bg-coffee-50 px-3 py-1 text-xs font-semibold"><Wifi size={12} className="mr-1 inline" />Wi-Fi</span> : null}
          {cafe.power_outlets ? <span className="rounded-full bg-coffee-50 px-3 py-1 text-xs font-semibold"><Zap size={12} className="mr-1 inline" />Outlets</span> : null}
          {cafe.has_restroom ? <span className="rounded-full bg-coffee-50 px-3 py-1 text-xs font-semibold">Restroom</span> : null}
        </div>
        
        {/* Price & View Row */}
        <div className="mt-4 pt-4 flex items-center justify-between border-t border-coffee-100">
          <span className="text-sm font-bold text-coffee-700">
            {priceText}
          </span>
          <span className="text-sm font-bold text-coffee-800">View café <ArrowRight size={14} className="inline" /></span>
        </div>
      </div>
    </Link>
  );
}
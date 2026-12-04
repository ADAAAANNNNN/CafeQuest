import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Wifi, Zap, Star, Heart, Phone, Instagram, Facebook, X, Image as ImageIcon } from 'lucide-react';
import api, { imageUrl } from '../services/api';
import MapView from '../components/MapView';

const money = (n) => `₱${Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
const field = "w-full rounded-xl border border-coffee-200 bg-white px-4 py-3 text-sm text-coffee-900 placeholder:text-coffee-500/60 focus:border-coffee-500";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

export default function CafePage({ user, notify }) {
  const { id } = useParams();
  const [cafe, setCafe] = useState(null);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [review, setReview] = useState({ rating: 5, title: '', comment: '' });
  const [reviewImage, setReviewImage] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const load = async () => {
    try {
      const [c, p, r] = await Promise.all([
        api.get(`/cafes/${id}`), 
        api.get(`/cafes/${id}/products`), 
        api.get(`/reviews/cafe/${id}`)
      ]);
      setCafe(c.data); 
      setProducts(p.data); 
      setReviews(r.data);
      
      if (user) {
        const favs = await api.get('/cafes/favorites/me');
        setIsFavorite(favs.data.some(f => f.cafe_id === Number(id)));
      }
    } catch (e) { notify(e.response?.data?.message || 'Unable to load café.'); }
  };

  useEffect(() => { load(); }, [id]);

  const toggleFavorite = async () => {
    if (!user) return notify('Log in to favorite.');
    try {
      const res = await api.post(`/cafes/${id}/favorite`);
      setIsFavorite(res.data.favorited);
      notify(res.data.message);
    } catch (e) { notify('Error adding favorite.'); }
  };

  const submit = async e => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('rating', review.rating);
    fd.append('title', review.title);
    fd.append('comment', review.comment);
    if (reviewImage) fd.append('image', reviewImage);

    try {
      await api.post(`/reviews/cafe/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setReview({ rating: 5, title: '', comment: '' });
      setReviewImage(null);
      notify('Your review has been posted.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not post review.'); }
  };

  if (!cafe) return <div className="mx-auto max-w-6xl px-5 py-20">Loading café...</div>;

  let ambienceText = 'Cafe discovery';
  if (cafe.ambience) {
    let arr = cafe.ambience;
    if (typeof arr === 'string') {
      try { arr = JSON.parse(arr); } catch { arr = cafe.ambience; }
    }
    ambienceText = Array.isArray(arr) ? arr.join(', ') : arr;
  }

  const hasGallery = cafe.gallery_images && cafe.gallery_images.length > 0;
  const coverImageSrc = hasGallery 
    ? imageUrl(cafe.gallery_images[0].image_url) 
    : (imageUrl(cafe.cover_image) || null);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 relative">
      <Link to="/" className="text-sm font-bold text-coffee-500 hover:text-coffee-800 transition">← Back to discover</Link>
      
      <div className="mt-5 overflow-hidden rounded-[2rem] bg-white shadow-soft">
        {coverImageSrc ? (
          <img src={coverImageSrc} className="h-72 w-full object-cover md:h-[420px]" alt={cafe.name} />
        ) : (
          <div className="h-72 md:h-[420px] bg-gray-100 flex flex-col items-center justify-center text-gray-300">
             <ImageIcon size={64} className="mb-3 opacity-50" />
             <p className="text-sm font-bold uppercase tracking-wider text-gray-400">No images uploaded yet</p>
          </div>
        )}
        
        <div className="grid gap-8 p-7 md:grid-cols-[1fr_350px] md:p-10">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-coffee-500">
              {ambienceText}
            </p>
            <h1 className="mt-2 text-4xl font-black">{cafe.name}</h1>
            <p className="mt-3 flex items-center gap-2 text-coffee-500">
              <MapPin size={16} /> {cafe.address || 'Address coming soon'} {cafe.city && `, ${cafe.city}`}
            </p>
            <p className="mt-6 max-w-3xl leading-7 text-coffee-700">{cafe.description || 'The café is completing its profile. Check back for more details.'}</p>
            
            {/* Fixed the 0s and added Restroom here */}
            <div className="mt-6 flex flex-wrap gap-3">
              {cafe.wifi_available === 1 ? (
                <span className="rounded-full bg-coffee-50 px-4 py-2 text-sm"><Wifi size={15} className="mr-2 inline" />Wi-Fi available</span>
              ) : null}
              
              {cafe.power_outlets === 1 ? (
                <span className="rounded-full bg-coffee-50 px-4 py-2 text-sm"><Zap size={15} className="mr-2 inline" />Power outlets</span>
              ) : null}
              
              {cafe.has_restroom === 1 ? (
                <span className="rounded-full bg-coffee-50 px-4 py-2 text-sm">🚻 Restroom available</span>
              ) : null}

              <span className="rounded-full bg-coffee-50 px-4 py-2 text-sm">
                <Star size={15} className="mr-2 inline" /> 
                {Number(cafe.average_rating || 0).toFixed(1)} ({cafe.review_count || 0} reviews)
              </span>
            </div>

            {hasGallery && (
              <div className="mt-8">
                <h3 className="text-sm font-black uppercase tracking-widest text-coffee-800 mb-3">Cafe Gallery</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {cafe.gallery_images.map(img => (
                    <img 
                      key={img.id} 
                      src={imageUrl(img.image_url)} 
                      className="h-32 w-full object-cover rounded-xl shadow-sm hover:scale-105 transition duration-300 cursor-pointer" 
                      alt="Cafe Gallery" 
                      onClick={() => setSelectedImage(imageUrl(img.image_url))}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <aside className="rounded-2xl bg-coffee-50 p-5 h-fit">
            <h3 className="font-black">Plan your visit</h3>
            
            <div className="mt-4 mb-5">
              <MapView cafe={cafe} />
            </div>

            <p className="text-sm font-bold text-coffee-800">Opening Hours</p>
            <p className="text-sm text-coffee-600">
              {cafe.opening_hours ? Object.entries(cafe.opening_hours).map(([day, time]) => <span key={day} className="block">{day}: {time}</span>) : 'Not specified'}
            </p>
            
            <p className="mt-4 text-sm text-coffee-600">{cafe.price_min ? `${money(cafe.price_min)} – ${money(cafe.price_max)} estimated budget` : 'Price range not provided'}</p>
            
            <div className="mt-4 space-y-2 border-t border-coffee-200 pt-4">
              {cafe.phone && (
                <p className="text-sm text-coffee-800 flex items-center gap-2">
                  <Phone size={15} /> {cafe.phone}
                </p>
              )}
              {cafe.instagram_url && (
                <a href={cafe.instagram_url} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-2">
                  <Instagram size={15} /> Instagram
                </a>
              )}
              {cafe.facebook_url && (
                <a href={cafe.facebook_url} target="_blank" rel="noreferrer" className="text-sm text-blue-700 hover:underline flex items-center gap-2">
                  <Facebook size={15} /> Facebook
                </a>
              )}
            </div>

            {user?.role === 'customer' && (
              <button onClick={toggleFavorite} className={`mt-5 w-full flex justify-center items-center gap-2 border p-2.5 rounded-xl font-bold transition ${isFavorite ? 'bg-red-50 border-red-200 text-red-600' : 'bg-white border-coffee-200 text-coffee-900 hover:bg-coffee-100'}`}>
                <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} /> {isFavorite ? 'Remove Favorite' : 'Add to Favorites'}
              </button>
            )}
          </aside>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-3xl font-black">The menu</h2>
        <p className="mt-2 text-coffee-500">A taste of what this café serves.</p>
        {products.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map(p => (
              <div key={p.id} className={`${card} overflow-hidden group cursor-pointer`} onClick={() => setSelectedImage(imageUrl(p.image_url))}>
                {p.image_url ? (
                  <img 
                    src={imageUrl(p.image_url)} 
                    className="h-48 w-full object-cover group-hover:scale-105 transition duration-300" 
                    alt={p.name} 
                  />
                ) : (
                  <div className="h-48 w-full bg-gray-100 flex items-center justify-center text-gray-300">
                    <ImageIcon size={32} />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex justify-between gap-3"><h3 className="font-black">{p.name}</h3><b>{money(p.price)}</b></div>
                  <p className="mt-2 text-sm text-coffee-500">{p.description}</p>
                  {p.is_best_seller === 1 && <span className="mt-3 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">★ Best seller</span>}
                </div>
              </div>
            ))}
          </div>
        ) : <p className="mt-5 rounded-2xl bg-white p-6 text-coffee-500">Menu items will appear here once the seller adds them.</p>}
      </section>

      {cafe.updates && cafe.updates.length > 0 && (
        <section className="mt-14">
          <h2 className="text-3xl font-black">Latest Updates</h2>
          <p className="mt-2 text-coffee-500">News and announcements from {cafe.name}.</p>
          <div className="mt-6 space-y-4">
            {cafe.updates.map((update) => (
              <div key={update.id} className={`${card} p-6`}>
                <h3 className="font-black text-xl">{update.title}</h3>
                <p className="text-xs text-coffee-400 mt-1">{new Date(update.created_at).toLocaleDateString()}</p>
                <p className="mt-3 text-coffee-700 leading-relaxed whitespace-pre-wrap">{update.content}</p>
                {update.image_url && (
                  <img src={imageUrl(update.image_url)} className="mt-4 rounded-xl max-h-64 object-cover cursor-pointer" onClick={() => setSelectedImage(imageUrl(update.image_url))} alt="Update attachment" />
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-14 grid gap-8 md:grid-cols-[.8fr_1.2fr]">
        <div>
          <h2 className="text-3xl font-black">Reviews</h2>
          <p className="mt-2 text-coffee-500">Real experiences from café-goers.</p>
          {user?.role === 'customer' ? (
            <form onSubmit={submit} className={`${card} mt-5 p-5`}>
              <h3 className="font-black">Share your experience</h3>
              <label className="mt-4 block text-sm font-semibold">Rating
                <select className={`${field} mt-2`} value={review.rating} onChange={e => setReview({ ...review, rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}
                </select>
              </label>
              <input className={`${field} mt-3`} placeholder="Review title (optional)" value={review.title} onChange={e => setReview({ ...review, title: e.target.value })} />
              <textarea className={`${field} mt-3`} rows="4" required placeholder="What did you think?" value={review.comment} onChange={e => setReview({ ...review, comment: e.target.value })} />
              <input type="file" accept="image/*" onChange={e => setReviewImage(e.target.files[0])} className="mt-3 text-sm block w-full text-coffee-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-coffee-50 file:text-coffee-700 hover:file:bg-coffee-100" />
              <button className={`${btn} mt-3 w-full`}>Post review</button>
            </form>
          ) : (
            <div className="mt-5 rounded-2xl bg-white p-5 text-sm text-coffee-600"> <Link className="font-bold underline" to="/login">Log in</Link> as a customer to write a review.</div>
          )}
        </div>
        
        <div className="space-y-4">
          {reviews.length ? reviews.map(r => (
            <article key={r.id} className={`${card} p-5`}>
              <div className="flex justify-between"><b>{r.customer_name}</b><span className="text-amber-500">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span></div>
              {r.title && <h4 className="mt-2 font-bold">{r.title}</h4>}
              <p className="mt-2 text-sm leading-6 text-coffee-600">{r.comment}</p>
              {r.image_url && <img src={imageUrl(r.image_url)} className="mt-3 rounded-xl max-h-48 object-cover cursor-pointer" onClick={() => setSelectedImage(imageUrl(r.image_url))} alt="Review attachment" />}
              {r.reply && <div className="mt-4 rounded-xl bg-coffee-50 p-4 text-sm"><b>Café response</b><p className="mt-1 text-coffee-600">{r.reply}</p></div>}
            </article>
          )) : <p className="rounded-2xl bg-white p-6 text-coffee-500">No reviews yet. Be the first to share your experience.</p>}
        </div>
      </section>

      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-5xl w-full max-h-[90vh] flex justify-center">
            <button 
              className="absolute -top-12 right-0 text-white hover:text-coffee-300 transition"
              onClick={() => setSelectedImage(null)}
            >
              <X size={32} />
            </button>
            <img 
              src={selectedImage} 
              className="max-h-[90vh] w-auto max-w-full object-contain rounded-xl shadow-2xl" 
              alt="Expanded view" 
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

    </div>
  );
}
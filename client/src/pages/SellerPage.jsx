import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Trash2, ArrowRight, Image as ImageIcon, Pencil, X } from 'lucide-react';
import api, { imageUrl } from '../services/api';

const money = (n) => `₱${Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const field = "w-full rounded-xl border border-coffee-200 bg-white px-4 py-3 text-sm text-coffee-900 placeholder:text-coffee-500/60 focus:border-coffee-500";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coffee-700 disabled:opacity-50";
const card = "rounded-3xl border border-coffee-100 bg-white shadow-soft";

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CATEGORIES = ['Coffee', 'Pastry', 'Beverages', 'Meal', 'Other'];

const blankCafe = {
  description: '', address: '', city: '',
  latitude: '', longitude: '',
  ambience: [], suitable_for: ['Studying'], wifi_available: false,
  power_outlets: false, has_restroom: false, price_min: '', price_max: '', phone: '',
  instagram_url: '', facebook_url: '', cover_image: '', is_published: false,
  opening_hours: {}
};

const blankProduct = { name: '', description: '', price: '', category: 'Coffee', is_best_seller: false };

export default function SellerPage({ user, notify }) {
  const [cafe, setCafe] = useState(null);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [tab, setTab] = useState('cafe');

  const [product, setProduct] = useState(blankProduct);
  const [image, setImage] = useState(null);

  // Menu edit modal
  const [editingProduct, setEditingProduct] = useState(null);
  const [editImage, setEditImage] = useState(null);

  const [update, setUpdate] = useState({ title: '', content: '' });
  const [updateImage, setUpdateImage] = useState(null);
  const [editingUpdate, setEditingUpdate] = useState(null); // { id, title, content }

  const [cafeForm, setCafeForm] = useState(blankCafe);
  const [ambiances, setAmbiances] = useState(['Cozy']);

  const [selectedDays, setSelectedDays] = useState([]);
  const [bulkOpenTime, setBulkOpenTime] = useState('8:00 AM');
  const [bulkCloseTime, setBulkCloseTime] = useState('10:00 PM');
  const [is24Hours, setIs24Hours] = useState(false);

  const load = async () => {
    try {
      const [c, p, r, u] = await Promise.all([
        api.get('/seller/me'),
        api.get('/products'),
        api.get('/seller/reviews'),
        api.get('/seller/updates').catch(() => ({ data: [] })),
      ]);
      setCafe(c.data);

      const has247 = Object.values(c.data.opening_hours || {}).some(time => time === 'Open 24 Hours');
      setIs24Hours(has247);

      setCafeForm({
        ...blankCafe,
        ...c.data,
        opening_hours: c.data.opening_hours || {},
        suitable_for: Array.isArray(c.data.suitable_for) ? c.data.suitable_for : []
      });
      setProducts(p.data);
      setReviews(r.data);
      setUpdates(u.data);
      setAmbiances(Array.isArray(c.data.ambience) ? c.data.ambience : ['Cozy']);
    } catch (e) { notify(e.response?.data?.message || 'Could not load seller dashboard.'); }
  };

  useEffect(() => { if (user?.role === 'seller') load(); }, []);

  if (!user || user.role !== 'seller') return (
    <div className="mx-auto max-w-4xl px-5 py-20">
      <h1 className="text-3xl font-black">Seller access only</h1>
      <p className="mt-2 text-coffee-600">Sign in with the seller account provided by the CafeQuest administrator.</p>
      <Link className={`${btn} mt-5`} to="/login">Log in</Link>
    </div>
  );

  const saveCafe = async e => {
    e.preventDefault();
    try {
      await api.put('/seller/cafe', { ...cafeForm, ambience: ambiances, is_published: Boolean(cafeForm.is_published) });
      notify('Café details saved.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not save café.'); }
  };

  const handle247Toggle = (checked) => {
    setIs24Hours(checked);
    if (checked) {
      const newHours = {};
      DAYS_OF_WEEK.forEach(day => { newHours[day] = 'Open 24 Hours'; });
      setCafeForm({ ...cafeForm, opening_hours: newHours });
      setSelectedDays([]);
    } else {
      setCafeForm({ ...cafeForm, opening_hours: {} });
    }
  };

  const applyBulkHours = () => {
    if (selectedDays.length === 0) return notify('Please select at least one day.');
    if (!bulkOpenTime || !bulkCloseTime) return notify('Please enter both open and close times.');

    const timeString = `${bulkOpenTime} – ${bulkCloseTime}`;
    const newHours = { ...cafeForm.opening_hours };
    selectedDays.forEach(day => { newHours[day] = timeString; });

    setCafeForm({ ...cafeForm, opening_hours: newHours });
    setSelectedDays([]);
    notify(`Applied hours to ${selectedDays.length} days. Don't forget to click Save!`);
  };

  const removeDay = (dayToRemove) => {
    const newHours = { ...cafeForm.opening_hours };
    delete newHours[dayToRemove];
    setCafeForm({ ...cafeForm, opening_hours: newHours });
  };

  const uploadGallery = async (e) => {
    const files = e.target.files;
    if (!files.length) return;
    const fd = new FormData();
    for (let i = 0; i < files.length; i++) fd.append('images', files[i]);
    try {
      await api.post('/seller/gallery', fd);
      notify('Gallery uploaded!');
      load();
    } catch (err) { notify(err.response?.data?.message || 'Error uploading gallery.'); }
  };

  const deleteGalleryImage = async (imageId) => {
    if (!window.confirm('Are you sure you want to delete this photo?')) return;
    try {
      await api.delete(`/seller/gallery/${imageId}`);
      notify('Photo deleted.');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Error deleting photo.');
    }
  };

  // ---------- Menu ----------
  const addProduct = async e => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(product).forEach(([k, v]) => fd.append(k, String(v)));
    if (image) fd.append('image', image);
    try {
      await api.post('/products', fd);
      setProduct(blankProduct);
      setImage(null);
      e.target.reset();
      notify('Menu item uploaded.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not add menu item.'); }
  };

  const startEditProduct = (p) => {
    setEditImage(null);
    setEditingProduct({
      id: p.id,
      name: p.name || '',
      description: p.description || '',
      price: p.price ?? '',
      category: p.category || 'Coffee',
      is_best_seller: Boolean(p.is_best_seller),
      is_available: p.is_available === undefined || p.is_available === null ? true : Boolean(p.is_available),
      image_url: p.image_url,
    });
  };

  const saveProduct = async e => {
    e.preventDefault();
    const p = editingProduct;
    if (p.price !== '' && (Number.isNaN(Number(p.price)) || Number(p.price) < 0)) {
      return notify('Please enter a valid price.');
    }
    const fd = new FormData();
    fd.append('name', p.name);
    fd.append('description', p.description);
    fd.append('price', p.price === '' ? '0' : String(p.price));
    fd.append('category', p.category);
    fd.append('is_best_seller', String(p.is_best_seller));
    fd.append('is_available', String(p.is_available));
    if (editImage) fd.append('image', editImage);
    try {
      await api.put(`/products/${p.id}`, fd);
      setEditingProduct(null);
      setEditImage(null);
      notify('Menu item updated.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not update menu item.'); }
  };

  const deleteProduct = async id => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await api.delete(`/products/${id}`);
      notify('Menu item deleted.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not delete item.'); }
  };

  // ---------- Reviews ----------
  const reply = async (id, text) => {
    try {
      await api.post(`/seller/reviews/${id}/reply`, { reply: text });
      notify('Reply posted.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not post reply.'); }
  };

  // ---------- Updates ----------
  const postUpdate = async e => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', update.title);
    fd.append('content', update.content);
    if (updateImage) fd.append('image', updateImage);

    try {
      await api.post('/seller/updates', fd);
      setUpdate({ title: '', content: '' });
      setUpdateImage(null);
      e.target.reset();
      notify('Café update published.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not publish update.'); }
  };

  const saveUpdateEdit = async () => {
    try {
      await api.put(`/seller/updates/${editingUpdate.id}`, { title: editingUpdate.title, content: editingUpdate.content });
      setEditingUpdate(null);
      notify('Update edited.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not edit update.'); }
  };

  const deleteUpdate = async id => {
    if (!window.confirm('Delete this update?')) return;
    try {
      await api.delete(`/seller/updates/${id}`);
      notify('Update deleted.');
      load();
    } catch (e) { notify(e.response?.data?.message || 'Could not delete update.'); }
  };

  const tabs = [['cafe', 'Café profile'], ['menu', 'Menu manager'], ['reviews', 'Reviews'], ['updates', 'Updates'], ['account', 'My account']];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-coffee-500">Seller workspace</p>
          <h1 className="mt-2 text-4xl font-black">{cafe?.name || 'Your café'}</h1>
          <p className="mt-2 text-coffee-500">Manage your café, menu, and customer conversations.</p>
        </div>
        <span className={`rounded-full px-4 py-2 text-xs font-bold ${cafe?.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
          {cafe?.is_published ? 'Published' : 'Draft — complete your profile'}
        </span>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`rounded-xl px-4 py-3 text-sm font-bold ${tab === id ? 'bg-coffee-900 text-white' : 'bg-white text-coffee-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'cafe' && (
        <form onSubmit={saveCafe} className={`${card} mt-6 p-6 md:p-8`}>
          <div className="mb-6">
            <h2 className="text-2xl font-black">Complete your café details</h2>
            <p className="mt-1 text-sm text-coffee-500">The admin created your café name. You are responsible for the remaining information.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold md:col-span-2">Description<textarea className={`${field} mt-2`} rows="3" value={cafeForm.description || ''} onChange={e => setCafeForm({ ...cafeForm, description: e.target.value })} /></label>
            <label className="text-sm font-bold md:col-span-2">Street address<input className={`${field} mt-2`} value={cafeForm.address || ''} onChange={e => setCafeForm({ ...cafeForm, address: e.target.value })} /></label>
            <label className="text-sm font-bold">City / municipality<input className={`${field} mt-2`} value={cafeForm.city || ''} onChange={e => setCafeForm({ ...cafeForm, city: e.target.value })} /></label>
            <label className="text-sm font-bold">Contact number<input className={`${field} mt-2`} value={cafeForm.phone || ''} onChange={e => setCafeForm({ ...cafeForm, phone: e.target.value })} /></label>

            <div className="md:col-span-2 mt-2 bg-coffee-50 p-5 rounded-2xl border border-coffee-100">
              <label className="text-sm font-bold block mb-4">Opening Hours</label>

              <label className="flex items-center gap-2 mb-5 cursor-pointer bg-white border border-coffee-200 p-3 rounded-xl w-fit shadow-sm">
                <input type="checkbox" checked={is24Hours} onChange={e => handle247Toggle(e.target.checked)} className="w-5 h-5 accent-coffee-900" />
                <span className="text-sm font-black text-coffee-900">Open 24 Hours / 24-7</span>
              </label>

              {!is24Hours && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                    <div>
                      <label className="text-xs font-bold text-coffee-600 block mb-1">Select Days</label>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK.map(day => (
                          <label key={day} className="flex items-center gap-1 text-xs bg-white border border-coffee-200 px-2 py-1.5 rounded cursor-pointer hover:bg-coffee-100 transition">
                            <input
                              type="checkbox"
                              checked={selectedDays.includes(day)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedDays([...selectedDays, day]);
                                else setSelectedDays(selectedDays.filter(d => d !== day));
                              }}
                            /> {day.slice(0, 3)}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-coffee-600 block mb-1">Open Time</label>
                          <input className={field} placeholder="e.g. 8:00 AM" value={bulkOpenTime} onChange={e => setBulkOpenTime(e.target.value)} />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-coffee-600 block mb-1">Close Time</label>
                          <input className={field} placeholder="e.g. 10:00 PM" value={bulkCloseTime} onChange={e => setBulkCloseTime(e.target.value)} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button type="button" onClick={applyBulkHours} className="mt-5 bg-coffee-900 hover:bg-coffee-700 text-white text-sm font-bold py-2.5 px-5 rounded-xl transition">
                    Apply to Selected Days
                  </button>
                </>
              )}

              {Object.keys(cafeForm.opening_hours || {}).length > 0 && (
                <div className="mt-5 border-t border-coffee-200 pt-4">
                  <h4 className="text-xs font-bold text-coffee-600 mb-2">Current Schedule</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(cafeForm.opening_hours).map(([day, time]) => (
                      <div key={day} className="flex items-center gap-2 bg-white border border-coffee-200 px-3 py-1.5 rounded-lg text-sm">
                        <strong>{day}</strong>: {time}
                        <button type="button" onClick={() => removeDay(day)} className="text-red-500 hover:text-red-700 ml-1">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <label className="text-sm font-bold">Latitude (optional)<input className={`${field} mt-2`} value={cafeForm.latitude || ''} onChange={e => setCafeForm({ ...cafeForm, latitude: e.target.value })} placeholder="e.g. 14.5995" /></label>
            <label className="text-sm font-bold">Longitude (optional)<input className={`${field} mt-2`} value={cafeForm.longitude || ''} onChange={e => setCafeForm({ ...cafeForm, longitude: e.target.value })} placeholder="e.g. 120.9842" /></label>
            <label className="text-sm font-bold">Minimum budget (₱)<input className={`${field} mt-2`} type="number" min="0" value={cafeForm.price_min || ''} onChange={e => setCafeForm({ ...cafeForm, price_min: e.target.value })} /></label>
            <label className="text-sm font-bold">Maximum budget (₱)<input className={`${field} mt-2`} type="number" min="0" value={cafeForm.price_max || ''} onChange={e => setCafeForm({ ...cafeForm, price_max: e.target.value })} /></label>

            <label className="text-sm font-bold">Instagram URL<input className={`${field} mt-2`} value={cafeForm.instagram_url || ''} onChange={e => setCafeForm({ ...cafeForm, instagram_url: e.target.value })} /></label>
            <label className="text-sm font-bold">Facebook URL<input className={`${field} mt-2`} value={cafeForm.facebook_url || ''} onChange={e => setCafeForm({ ...cafeForm, facebook_url: e.target.value })} /></label>

            <div className="md:col-span-2">
              <label className="text-sm font-bold block mb-2">Ambiance (Select multiple)</label>
              <div className="flex flex-wrap gap-3">
                {['Cozy', 'Minimalist', 'Quiet', 'Lively', 'Rustic', 'Modern'].map(a => (
                  <label key={a} className="flex items-center gap-1 text-sm bg-white border border-coffee-100 px-3 py-2 rounded-lg cursor-pointer hover:bg-coffee-50">
                    <input type="checkbox" checked={ambiances.includes(a)} onChange={(e) => {
                      if (e.target.checked) setAmbiances([...ambiances, a]);
                      else setAmbiances(ambiances.filter(x => x !== a));
                    }} /> {a}
                  </label>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 mt-4">
              <label className="text-sm font-bold block mb-2">Cafe Gallery (Select multiple images 5-10)</label>
              <input type="file" multiple accept="image/*" onChange={uploadGallery} className="border p-2 rounded w-full" />

              <div className="mt-3 flex flex-wrap gap-3">
                {cafe?.gallery_images?.map(img => (
                  <div key={img.id} className="relative group">
                    <img src={imageUrl(img.image_url)} className="h-24 w-24 object-cover rounded-xl border border-coffee-200 shadow-sm" alt="Gallery item" />
                    <button
                      type="button"
                      onClick={() => deleteGalleryImage(img.id)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                      title="Delete photo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {(!cafe?.gallery_images || cafe.gallery_images.length === 0) && (
                  <p className="text-sm text-coffee-500 py-2">No gallery photos uploaded yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-5 text-sm font-semibold">
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(cafeForm.wifi_available)} onChange={e => setCafeForm({ ...cafeForm, wifi_available: e.target.checked })} /> Wi-Fi available</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(cafeForm.power_outlets)} onChange={e => setCafeForm({ ...cafeForm, power_outlets: e.target.checked })} /> Power outlets</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(cafeForm.has_restroom)} onChange={e => setCafeForm({ ...cafeForm, has_restroom: e.target.checked })} /> Restroom available</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(cafeForm.is_published)} onChange={e => setCafeForm({ ...cafeForm, is_published: e.target.checked })} /> Publish café listing</label>
          </div>
          <button className={`${btn} mt-7`}>Save café details</button>
        </form>
      )}

      {tab === 'menu' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
          <form onSubmit={addProduct} className={`${card} h-fit p-6`}>
            <h2 className="text-xl font-black">Add menu item</h2>
            <p className="mt-1 text-sm text-coffee-500">Upload a photo of the menu or individual items.</p>
            <label className="mt-5 block text-sm font-bold">Category
              <select className={`${field} mt-2`} value={product.category} onChange={e => setProduct({ ...product, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="mt-4 block text-sm font-bold">Item Name (Optional if just uploading a photo)
              <input className={`${field} mt-2`} value={product.name} onChange={e => setProduct({ ...product, name: e.target.value })} />
            </label>
            <label className="mt-4 block text-sm font-bold">Price (₱)
              <input className={`${field} mt-2`} type="number" min="0" step="0.01" placeholder="e.g. 150" value={product.price} onChange={e => setProduct({ ...product, price: e.target.value })} />
            </label>
            <label className="mt-4 block text-sm font-bold">Description (optional)
              <textarea className={`${field} mt-2`} rows="2" value={product.description} onChange={e => setProduct({ ...product, description: e.target.value })} />
            </label>
            <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={product.is_best_seller} onChange={e => setProduct({ ...product, is_best_seller: e.target.checked })} /> Best seller
            </label>
            <label className="mt-4 block text-sm font-bold">Menu Image<input className={`${field} mt-2 file:mr-3 file:rounded-lg file:border-0 file:bg-coffee-100 file:px-3 file:py-2`} type="file" accept="image/*" required onChange={e => setImage(e.target.files[0])} /></label>
            <button className={`${btn} mt-6 w-full`}><Upload size={16} /> Add menu item</button>
          </form>

          <div className="space-y-3">
            {products.map(p => (
              <div key={p.id} className={`${card} flex items-center gap-4 p-4`}>
                {p.image_url ? (
                  <img className="h-20 w-20 rounded-xl object-cover" src={imageUrl(p.image_url)} alt={p.name} />
                ) : (
                  <div className="h-20 w-20 rounded-xl bg-gray-100 flex items-center justify-center text-gray-300">
                    <ImageIcon size={20} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-black">{p.name}</h3>
                  <p className="text-sm text-coffee-500">
                    {p.category} · {Number(p.price) > 0 ? money(p.price) : 'No price set'} {p.is_best_seller ? '· Best seller' : ''} {p.is_available === 0 || p.is_available === false ? '· Unavailable' : ''}
                  </p>
                </div>
                <button onClick={() => startEditProduct(p)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-coffee-700 hover:bg-coffee-50"><Pencil size={14} /> Edit</button>
                <button onClick={() => deleteProduct(p.id)} className="rounded-xl p-3 text-red-600 hover:bg-red-50" title="Delete item"><Trash2 size={18} /></button>
              </div>
            ))}
            {!products.length && <div className={`${card} p-8 text-center text-coffee-500`}>Your menu items will appear here.</div>}
          </div>
        </div>
      )}

      {/* Edit menu item modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setEditingProduct(null)}>
          <form onSubmit={saveProduct} onClick={e => e.stopPropagation()} className={`${card} max-h-[90vh] w-full max-w-lg overflow-y-auto p-6`}>
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-black">Edit menu item</h2>
              <button type="button" onClick={() => setEditingProduct(null)} className="rounded-lg p-1 text-coffee-500 hover:bg-coffee-50"><X size={20} /></button>
            </div>

            {(editImage || editingProduct.image_url) && (
              <img
                className="mt-4 h-32 w-32 rounded-xl object-cover"
                src={editImage ? URL.createObjectURL(editImage) : imageUrl(editingProduct.image_url)}
                alt="Menu item"
              />
            )}

            <label className="mt-4 block text-sm font-bold">Item name
              <input className={`${field} mt-2`} value={editingProduct.name} onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })} />
            </label>
            <label className="mt-4 block text-sm font-bold">Price (₱)
              <input className={`${field} mt-2`} type="number" min="0" step="0.01" value={editingProduct.price} onChange={e => setEditingProduct({ ...editingProduct, price: e.target.value })} />
            </label>
            <label className="mt-4 block text-sm font-bold">Category
              <select className={`${field} mt-2`} value={editingProduct.category} onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}>
                {[...new Set([...CATEGORIES, editingProduct.category])].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="mt-4 block text-sm font-bold">Description
              <textarea className={`${field} mt-2`} rows="3" value={editingProduct.description} onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })} />
            </label>
            <label className="mt-4 block text-sm font-bold">Replace image (optional)
              <input className={`${field} mt-2 file:mr-3 file:rounded-lg file:border-0 file:bg-coffee-100 file:px-3 file:py-2`} type="file" accept="image/*" onChange={e => setEditImage(e.target.files[0] || null)} />
            </label>
            <div className="mt-4 flex flex-wrap gap-5 text-sm font-semibold">
              <label className="flex items-center gap-2"><input type="checkbox" checked={editingProduct.is_best_seller} onChange={e => setEditingProduct({ ...editingProduct, is_best_seller: e.target.checked })} /> Best seller</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={editingProduct.is_available} onChange={e => setEditingProduct({ ...editingProduct, is_available: e.target.checked })} /> Available</label>
            </div>
            <div className="mt-6 flex gap-3">
              <button className={btn}>Save changes</button>
              <button type="button" onClick={() => setEditingProduct(null)} className="rounded-xl px-5 py-3 text-sm font-bold text-coffee-700 hover:bg-coffee-50">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="mt-6 space-y-4">
          {reviews.map(r => <ReviewReply key={r.id} review={r} onReply={reply} />)}
          {!reviews.length && <div className={`${card} p-8 text-coffee-500`}>No customer reviews yet.</div>}
        </div>
      )}

      {tab === 'updates' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
          <form onSubmit={postUpdate} className={`${card} h-fit p-6`}>
            <h2 className="text-xl font-black">Post a café update</h2>
            <input className={`${field} mt-5`} required placeholder="Update title" value={update.title} onChange={e => setUpdate({ ...update, title: e.target.value })} />
            <textarea className={`${field} mt-3`} rows="5" required placeholder="Share new offers, schedule changes, or announcements..." value={update.content} onChange={e => setUpdate({ ...update, content: e.target.value })} />

            <label className="mt-4 block text-sm font-bold">Update Image (Optional)
              <input type="file" accept="image/*" onChange={e => setUpdateImage(e.target.files[0])} className="mt-2 text-sm block w-full text-coffee-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-coffee-50 file:text-coffee-700 hover:file:bg-coffee-100" />
            </label>

            <button className={`${btn} mt-4`}>Publish update</button>
          </form>

          <div className="space-y-3">
            <h2 className="text-xl font-black">Your posted updates</h2>
            {updates.map(u => (
              <div key={u.id} className={`${card} p-5`}>
                {editingUpdate?.id === u.id ? (
                  <>
                    <input className={field} value={editingUpdate.title} onChange={e => setEditingUpdate({ ...editingUpdate, title: e.target.value })} />
                    <textarea className={`${field} mt-3`} rows="4" value={editingUpdate.content} onChange={e => setEditingUpdate({ ...editingUpdate, content: e.target.value })} />
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={saveUpdateEdit} className={btn}>Save</button>
                      <button type="button" onClick={() => setEditingUpdate(null)} className="rounded-xl px-5 py-3 text-sm font-bold text-coffee-700 hover:bg-coffee-50">Cancel</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-black">{u.title}</h3>
                        {u.created_at && <p className="text-xs text-coffee-500">{fmtDate(u.created_at)}</p>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button type="button" onClick={() => setEditingUpdate({ id: u.id, title: u.title, content: u.content })} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold text-coffee-700 hover:bg-coffee-50"><Pencil size={14} /> Edit</button>
                        <button type="button" onClick={() => deleteUpdate(u.id)} className="rounded-xl p-2 text-red-600 hover:bg-red-50" title="Delete update"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm text-coffee-600">{u.content}</p>
                    {u.image_url && <img src={imageUrl(u.image_url)} alt={u.title} className="mt-3 max-h-64 rounded-xl object-cover" />}
                  </>
                )}
              </div>
            ))}
            {!updates.length && <div className={`${card} p-8 text-center text-coffee-500`}>Updates you publish will appear here.</div>}
          </div>
        </div>
      )}

      {tab === 'account' && (
        <div className={`${card} mt-6 p-6`}>
          <h2 className="text-xl font-black">Seller account</h2>
          <p className="mt-2 text-sm text-coffee-500">Update your personal information and password separately from your café profile.</p>
          <Link className={`${btn} mt-5`} to="/profile">Manage my profile <ArrowRight size={16} /></Link>
        </div>
      )}
    </div>
  );
}

function ReviewReply({ review, onReply }) {
  const [text, setText] = useState(review.reply || '');
  return (
    <div className={`${card} p-5`}>
      <div className="flex flex-wrap justify-between gap-2">
        <b>{review.customer_name}</b>
        <span className="text-amber-500">{'★'.repeat(review.rating)}</span>
      </div>
      {review.title && <p className="mt-3 font-bold">{review.title}</p>}
      <p className="mt-3 text-sm text-coffee-600">{review.comment}</p>
      {review.image_url && <img src={imageUrl(review.image_url)} alt="Review" className="mt-3 max-h-64 rounded-xl object-cover" />}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input className={field} placeholder="Write a response..." value={text} onChange={e => setText(e.target.value)} />
        <button className={btn} onClick={() => onReply(review.id, text)}>Reply</button>
      </div>
    </div>
  );
}
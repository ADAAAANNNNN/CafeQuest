
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cafequest_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const imageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;

  const base = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api')
    .replace(/\/api$/, '');

  return `${base}${path}`;
};

export default api;
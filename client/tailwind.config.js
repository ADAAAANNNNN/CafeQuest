/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: { colors: { coffee: { 50:'#f8f5ef',100:'#eee7dc',200:'#ded0bd',500:'#9b6b45',700:'#68452f',900:'#38271e' } }, boxShadow: { soft:'0 12px 40px rgba(56,39,30,.08)' } } },
  plugins: [],
}

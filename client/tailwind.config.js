/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'starparth-navy': '#1A2744',
        'starparth-red': '#7B1818',
        'starparth-gold': '#E8A020',
        'starparth-bg': '#EDEAE4',
      },
      fontFamily: {
        sans: ['Arial', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

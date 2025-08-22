/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,css}'],
  theme: {
    extend: {
      colors: {
        redC: '#D1495B',
        blackC: '#2D3142',
        blueC: '#0077B6',
        accent: '#38B000'
      }
    },
  },
  plugins: [],
}

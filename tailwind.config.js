/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        "primary": "#13ec5b",
        "primary-hover": "#0fb847",
        "background-light": "#0a160e",
        "background-dark": "#0a160e",
        "surface-dark": "#162e20",
        "input-bg": "#193322",
        "input-border": "#326744",
      },
      fontFamily: {
        "display": ["Inter", "sans-serif"]
      }
    },
  },
  plugins: [],
}

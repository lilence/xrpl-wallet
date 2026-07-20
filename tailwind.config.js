/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        trust: '#f59e0b', // orange — "Провести линию доверия"
        untrust: '#1e3a8a', // dark blue — "Разорвать линию доверия"
      },
    },
  },
  plugins: [],
}

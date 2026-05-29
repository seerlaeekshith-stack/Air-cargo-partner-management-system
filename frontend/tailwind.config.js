/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        aviation: {
          50: '#F0F4FA',
          100: '#E1E9F5',
          200: '#C3D5EC',
          300: '#99B9E0',
          400: '#6995D1',
          500: '#4672B3',
          600: '#34558F',
          700: '#2A4373',
          800: '#22355A',
          900: '#1A2844',
          950: '#0F1829', // aviation blue core background
        },
        silver: {
          50: '#F8F9FA',
          100: '#F1F3F5',
          200: '#E9ECEF',
          300: '#DEE2E6',
          400: '#CED4DA',
          500: '#ADB5BD',
          600: '#868E96',
          700: '#495057',
          800: '#343A40',
          900: '#212529',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        premium: '0 4px 20px -2px rgba(15, 24, 41, 0.08), 0 2px 8px -1px rgba(15, 24, 41, 0.04)',
        glass: '0 8px 32px 0 rgba(15, 24, 41, 0.12)',
      }
    },
  },
  plugins: [],
}

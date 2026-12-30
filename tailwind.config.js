/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F5F2FF',
        'paper-2': '#EAE4FD',
        graphite: '#1A1140',
        line: '#DCD3F7',
        cobalt: {
          DEFAULT: '#5B3DF5',
          deep: '#2D1B94',
          pale: '#ECE7FF'
        },
        flame: {
          DEFAULT: '#FF5A36',
          pale: '#FFE6DE'
        },
        mint: {
          DEFAULT: '#0DA877',
          pale: '#D9F5EA'
        },
        rose: {
          DEFAULT: '#E02B66',
          pale: '#FFE0EA'
        },
        zest: { DEFAULT: '#CBF33C', deep: '#A6D011' },
        sun: { DEFAULT: '#FFC72C', pale: '#FFF1C7' },
        night: '#0F0A2E'
      },
      borderRadius: {
        DEFAULT: '12px',
        md: '12px',
        lg: '14px',
        xl: '18px',
        '2xl': '24px',
        '3xl': '32px'
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'Inter', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif']
      },
      boxShadow: {
        pop: '0 10px 30px -12px rgba(60, 30, 200, 0.45)',
        card: '0 8px 24px -14px rgba(60, 30, 200, 0.35)'
      }
    }
  },
  plugins: []
}

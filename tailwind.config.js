export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'sans-serif'],
        serif: ['"Noto Serif SC"', '"Songti SC"', '"STSong"', '"Source Han Serif SC"', 'serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        paper: '#F6F5F1',
        ink: {
          900: '#18181B',
          700: '#3F3F46',
          500: '#71717A',
          400: '#A1A1AA',
          300: '#D4D4D8',
          200: '#E4E4E7',
          100: '#ECEBE6',
        },
        amber: {
          DEFAULT: '#B8621E',
          soft: '#F5E8DA',
        },
        rose: '#B54852',
        teal: '#2A7B70',
      },
      letterSpacing: {
        tightest: '-0.035em',
        tighter: '-0.02em',
      },
      transitionTimingFunction: {
        decel: 'cubic-bezier(0.16, 0.84, 0.24, 1)',
        settle: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}

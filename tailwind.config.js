export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        // 冷白纸感底色，比纯白低一档，玻璃层才浮得起来
        paper: '#F4F5F9',
        // 文字与描边
        ink: {
          900: '#16161F',
          700: '#40404F',
          500: '#71717F',
          400: '#9399A8',
          300: '#B9BFCC',
          200: '#DCE0E9',
          100: '#EAEDF3',
        },
        // 唯一的强调色：胶片倒角的暖琥珀
        amber: {
          DEFAULT: '#D08430',
          soft: '#F6E5CB',
        },
        rose: '#C0555F',
        teal: '#2C8479',
      },
      letterSpacing: {
        tightest: '-0.045em',
        tighter: '-0.03em',
      },
      transitionTimingFunction: {
        decel: 'cubic-bezier(0.16, 0.84, 0.24, 1)',
        settle: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      boxShadow: {
        // 玻璃层阴影：短而实，长而淡，模拟厚玻璃的落影
        glass: '0 1px 1px rgba(18, 20, 34, 0.04), 0 8px 24px -12px rgba(18, 20, 34, 0.10), 0 24px 56px -32px rgba(18, 20, 34, 0.14)',
        lift: '0 2px 4px rgba(18, 20, 34, 0.05), 0 16px 32px -14px rgba(18, 20, 34, 0.16), 0 40px 80px -40px rgba(18, 20, 34, 0.22)',
        sheet: '0 24px 80px -20px rgba(18, 20, 34, 0.28), 0 8px 24px -8px rgba(18, 20, 34, 0.12)',
      },
    },
  },
  plugins: [],
}

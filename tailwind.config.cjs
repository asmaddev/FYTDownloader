const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        panel: v('panel'),
        card: v('card'),
        line: v('line'),
        ink: v('ink'),
        muted: v('muted'),
        side: v('side'),
        sideInk: v('side-ink'),
        sideMuted: v('side-muted'),
        accent: v('accent'),
        accent2: v('accent2'),
        onAccent: v('on-accent'),
        ok: v('ok'),
        warn: v('warn'),
        bad: v('bad'),
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};

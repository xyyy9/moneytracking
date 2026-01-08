// Theme configuration - All colors in one place for easy customization

export const theme = {
  // Primary colors
  primary: '#5B9A6F',      // Green - main actions, income (more saturated)
  primaryHover: '#6DB585', // Teal - hover states

  // Secondary colors
  secondary: '#6BA3C4',    // Blue - info, export (more saturated)
  secondaryHover: '#85B8D4',

  // Accent colors
  accent: '#E07A7A',       // Coral/Rose - expense, delete, warnings (more saturated)
  accentHover: '#E99494',

  // Neutral colors
  neutral: '#D4B87A',      // Golden taupe (more saturated)

  // Text colors
  text: {
    primary: '#FFFFFF',
    secondary: '#94A3B8',   // slate-400
    muted: '#64748B',       // slate-500
    disabled: '#475569',    // slate-600
  },

  // Background colors
  bg: {
    primary: '#020617',     // slate-950
    secondary: '#0F172A',   // slate-900
    card: 'rgba(30, 41, 59, 0.5)', // slate-800/50
    hover: 'rgba(51, 65, 85, 0.5)', // slate-700/50
  },

  // Border colors
  border: {
    primary: 'rgba(51, 65, 85, 0.5)', // slate-700/50
    secondary: 'rgba(71, 85, 105, 0.5)', // slate-600/50
  },

  // Category colors for pie chart (more saturated palette)
  categoryPalette: [
    '#5B9A6F', // green
    '#9B7ED4', // purple
    '#E07A7A', // coral
    '#6BA3C4', // blue
    '#D4B87A', // golden
    '#5BBDA0', // mint
    '#C75B7A', // magenta
    '#4DBAB0', // teal
    '#E8A07A', // peach
    '#7AB87A', // lime green
  ],

  // Chart specific colors
  chart: {
    income: '#5B9A6F',
    expense: '#E07A7A',
    grid: '#334155',
    axis: '#94A3B8',
    area: '#5B9A6F',
    areaGradientStart: 'rgba(91, 154, 111, 0.3)',
    areaGradientEnd: 'rgba(91, 154, 111, 0)',
  },

  // Status colors
  status: {
    success: '#5B9A6F',
    warning: '#D4B87A',
    error: '#E07A7A',
    info: '#6BA3C4',
  },
};

// Tailwind-compatible class strings
export const tw = {
  // Primary button
  btnPrimary: 'bg-[#5B9A6F] hover:bg-[#6DB585] text-white',
  btnPrimaryOutline: 'border-[#5B9A6F] text-[#5B9A6F] hover:bg-[#5B9A6F]/10',

  // Secondary button
  btnSecondary: 'bg-[#6BA3C4] hover:bg-[#85B8D4] text-white',
  btnSecondaryOutline: 'border-[#6BA3C4] text-[#6BA3C4] hover:bg-[#6BA3C4]/10',

  // Accent/Danger button
  btnAccent: 'bg-[#E07A7A] hover:bg-[#E99494] text-white',
  btnAccentOutline: 'text-[#E07A7A] hover:bg-[#E07A7A]/20',

  // Text colors
  textPrimary: 'text-white',
  textSecondary: 'text-slate-400',
  textMuted: 'text-slate-500',

  // Income/Expense specific
  income: 'text-[#5B9A6F]',
  incomeBg: 'bg-[#5B9A6F]/10',
  expense: 'text-[#E07A7A]',
  expenseBg: 'bg-[#E07A7A]/10',

  // Info/Secondary
  info: 'text-[#6BA3C4]',
  infoBg: 'bg-[#6BA3C4]/10',

  // Card styles
  card: 'bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl',
  cardHover: 'hover:border-slate-600',

  // Input styles
  input: 'bg-slate-800 border-slate-700 focus:border-slate-500 text-white',

  // Tag styles
  tagCredit: 'bg-[#9B7ED4]/20 text-[#9B7ED4]',
  tagDebit: 'bg-[#4DBAB0]/20 text-[#4DBAB0]',
};

export default theme;
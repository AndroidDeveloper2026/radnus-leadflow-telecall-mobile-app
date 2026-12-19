// Radnus WorkFlow palette — mirrors the web app (purple brand, pink accent, lavender canvas).
export const C = {
  brand: '#5b1d9b', // headers
  brandDark: '#3d0f72',
  headerTop: '#5b1d9b', // header gradient start
  headerEnd: '#8e24aa', // header gradient end
  tab: '#6a1b9a', // active tab / segment
  primary: '#7a2bb5', // primary actions, selection
  accent: '#e8317a', // active tab, highlights
  bg: '#fcf5fc',
  card: '#ffffff',
  ink: '#1f1147',
  mute: '#6b6585',
  line: '#eadff2',
  lineSoft: '#f3e9f7',
  blue: '#3f51d9',
  green: '#16a34a',
  red: '#d3206a',
  amber: '#d97706',
  purpleBg: '#f1e1fb',
  blueBg: '#e1e9ff',
  greenBg: '#dff7e8',
  redBg: '#ffe3ea',
  yellowBg: '#fff0cf',
  tealBg: '#d9f5f3',
  gradient: ['#5b2bb8', '#e8317a'], // purple -> pink (buttons, hero)
  gradientDeep: ['#5b1d9b', '#b83bb8'], // header-style purple
};
// Icon-circle tones used by stat cards (same set as the web StatCard).
export const TONE = {
  purple: { bg: C.purpleBg, fg: C.primary },
  blue: { bg: C.blueBg, fg: C.blue },
  green: { bg: C.greenBg, fg: C.green },
  yellow: { bg: C.yellowBg, fg: '#f59e0b' },
  red: { bg: C.redBg, fg: C.red },
};
export const PRIORITY = {
  1: { label: 'High', color: '#c2185b', bg: C.redBg },
  2: { label: 'Medium', color: '#b7791f', bg: C.yellowBg },
  3: { label: 'Low', color: '#2f4fd0', bg: C.blueBg },
};
// Contact status pills — same colours as the web table.
export const STATUS_TONE = {
  NEW: { color: '#15803d', bg: C.greenBg },
  ASSIGNED: { color: '#2f4fd0', bg: C.blueBg },
  IN_PROGRESS: { color: '#5f2196', bg: C.purpleBg },
  FOLLOW_UP: { color: '#b7791f', bg: C.yellowBg },
  COMPLETED: { color: '#0f766e', bg: C.tealBg },
};

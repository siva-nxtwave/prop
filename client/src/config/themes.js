export const DEFAULT_THEME_ID = 'moonlight';
export const THEME_STORAGE_KEY = 'letter_visual_theme';

export const THEMES = [
  {
    id: 'moonlight',
    name: 'Moonlight',
    shortLabel: 'Moonlight',
    mode: 'dark',
    description: 'Midnight navy, moonlit illumination & floating particles',
    swatch: ['#071024', '#DCE8FF', '#8FB2E8'],
    particleColors: [
      '235, 242, 255', // moonlight white
      '200, 218, 248', // silver-blue
      '143, 178, 232', // moonlit blue
    ],
    vignetteColor: 'rgba(7, 16, 36, 0.75)',
    themeMetaColor: '#071024',
  },
  {
    id: 'midnight-romance',
    name: 'Midnight Romance',
    shortLabel: 'Midnight',
    mode: 'dark',
    description: 'Deep black, subtle stars, white text & silver lighting',
    swatch: ['#050507', '#F4F6FA', '#C5CBD8'],
    particleColors: [
      '244, 246, 250', // crisp white
      '197, 203, 216', // soft silver
      '217, 198, 165', // subtle champagne hint
    ],
    vignetteColor: 'rgba(5, 5, 7, 0.78)',
    themeMetaColor: '#050507',
  },
  {
    id: 'rose-noir',
    name: 'Rose Noir',
    shortLabel: 'Rose Noir',
    mode: 'dark',
    description: 'Deep burgundy, muted rose accents & cinematic shadows',
    swatch: ['#16070C', '#D98C9B', '#FAF2F4'],
    particleColors: [
      '250, 242, 244', // soft ivory-rose
      '217, 140, 155', // muted rose
      '214, 176, 150', // warm blush gold
    ],
    vignetteColor: 'rgba(22, 7, 12, 0.78)',
    themeMetaColor: '#16070C',
  },
  {
    id: 'starlit-dreams',
    name: 'Starlit Dreams',
    shortLabel: 'Starlit',
    mode: 'dark',
    description: 'Cosmic nebula atmosphere, purple & blue starlight',
    swatch: ['#070617', '#A78BFA', '#7CA7FF'],
    particleColors: [
      '243, 245, 255', // star white
      '167, 139, 250', // soft violet
      '124, 167, 255', // cosmic blue
      '217, 183, 126', // distant gold star
    ],
    vignetteColor: 'rgba(7, 6, 23, 0.76)',
    themeMetaColor: '#070617',
  },
];

export function getThemeById(themeId) {
  return THEMES.find((theme) => theme.id === themeId) || THEMES[0];
}

export function loadSavedThemeId() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return THEMES.some((theme) => theme.id === saved) ? saved : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function saveThemeId(themeId) {
  try {
    if (THEMES.some((theme) => theme.id === themeId)) {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
    }
  } catch {
    // Ignore storage limits in private browsing
  }
}

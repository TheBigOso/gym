/**
 * gymbro design tokens. One source of truth for colour, spacing, type and radius.
 * Values come from the approved mockup: black background, white text, bright orange highlight.
 */

import '@/global.css';

export const colors = {
  background: '#000000',
  surface: '#121212',
  surfaceRaised: '#1C1C1C',
  line: '#2B2B2B',
  text: '#FFFFFF',
  textMuted: '#A6A6A6',
  accent: '#FF7A1A',
  accentSoft: 'rgba(255,122,26,0.12)',
  onAccent: '#000000',
  scrim: 'rgba(0,0,0,0.6)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  full: 9999,
} as const;

export const type = {
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  heading: { fontSize: 21, fontWeight: '600', color: colors.text },
  body: { fontSize: 16, fontWeight: '400', color: colors.text },
  bodyBold: { fontSize: 16, fontWeight: '600', color: colors.text },
  small: { fontSize: 14, fontWeight: '400', color: colors.textMuted },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
} as const;

/** Smallest height and width of anything that can be tapped (GYM-22). */
export const touchTarget = 44;

/** Widths where the frame changes (GYM-02, from GYM-22 and the mockup boards). */
export const breakpoints = {
  /** Under this width: phone, with the bottom bar. */
  tablet: 600,
  /** Over this width: computer, with the side menu. Up to and including it: tablet, with the rail. */
  desktop: 1024,
  /** A window shorter than this has no room for the rail or the side menu and keeps the bottom bar. */
  railMinHeight: 500,
} as const;

export const layout = {
  bottomBarHeight: 64,
  railWidth: 88,
  sideMenuWidth: 264,
  menuPanelWidth: 320,
  topBarHeight: 56,
} as const;
